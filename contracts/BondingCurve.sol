// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @notice Pump.fun-style virtual-reserve constant-product AMM, denominated in
/// the chain's NATIVE currency. On Arc that's USDC; on Hardhat it's ETH — the
/// math is identical, which is the whole point of Arc's USDC-as-native design.
///
///   x = virtualUSDC + realReserve
///   y = virtualTokens - tokensSold
///   x * y = k
///
/// Buys send `msg.value`. Sells receive native via low-level call. A 1% fee is
/// skimmed on both sides and sent to the treasury. Curve locks at 10k raised.
contract BondingCurve is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    struct CurveState {
        uint128 virtualUSDC;
        uint128 virtualTokens;
        uint128 realReserve;       // native balance attributable to this curve
        uint128 tokensSold;
        address creator;
        bool graduated;
        bool initialized;
    }

    address public factory;
    address public treasury;

    uint128 public constant VIRTUAL_USDC = 6_000 * 1e18;
    uint128 public constant VIRTUAL_TOKENS = 1_000_000_000 * 1e18;
    uint128 public constant GRADUATION_THRESHOLD = 10_000 * 1e18;
    uint16  public constant FEE_BPS = 100;
    uint16  public constant BPS_DENOMINATOR = 10_000;

    mapping(address token => CurveState) public curves;

    event TokenRegistered(address indexed token, address indexed creator);
    event Buy(
        address indexed token,
        address indexed buyer,
        uint256 usdcIn,
        uint256 fee,
        uint256 tokensOut,
        uint256 newPrice
    );
    event Sell(
        address indexed token,
        address indexed seller,
        uint256 tokensIn,
        uint256 usdcOut,
        uint256 fee,
        uint256 newPrice
    );
    event Graduated(address indexed token, uint256 usdcRaised, uint256 tokensSold);

    error NotFactory();
    error AlreadyInitialized();
    error NotInitialized();
    error Graduated_();
    error ZeroAmount();
    error SlippageExceeded();
    error InsufficientLiquidity();
    error TransferFailed();

    modifier onlyFactory() {
        if (msg.sender != factory) revert NotFactory();
        _;
    }

    constructor(address treasury_) Ownable(msg.sender) {
        treasury = treasury_;
    }

    function setFactory(address factory_) external onlyOwner {
        factory = factory_;
    }

    function setTreasury(address treasury_) external onlyOwner {
        treasury = treasury_;
    }

    function registerToken(address token, address creator_) external onlyFactory {
        CurveState storage c = curves[token];
        if (c.initialized) revert AlreadyInitialized();
        c.virtualUSDC = VIRTUAL_USDC;
        c.virtualTokens = VIRTUAL_TOKENS;
        c.creator = creator_;
        c.initialized = true;
        emit TokenRegistered(token, creator_);
    }

    // -------------------- TRADING --------------------

    /// @notice Buy tokens with native USDC. Send `msg.value` USDC; receive tokens.
    function buy(address token, uint256 minTokensOut)
        external
        payable
        nonReentrant
        returns (uint256 tokensOut)
    {
        return _buy(msg.sender, token, msg.value, minTokensOut);
    }

    /// @dev Factory-invoked variant: credits `recipient` with tokens using forwarded msg.value.
    function buyFor(address recipient, address token, uint256 minTokensOut)
        external
        payable
        onlyFactory
        nonReentrant
        returns (uint256 tokensOut)
    {
        return _buy(recipient, token, msg.value, minTokensOut);
    }

    function _buy(address recipient, address token, uint256 usdcIn, uint256 minTokensOut)
        internal
        returns (uint256 tokensOut)
    {
        CurveState storage c = curves[token];
        if (!c.initialized) revert NotInitialized();
        if (c.graduated) revert Graduated_();
        if (usdcIn == 0) revert ZeroAmount();

        uint256 fee = (usdcIn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 usdcForCurve = usdcIn - fee;

        uint256 x = uint256(c.virtualUSDC) + uint256(c.realReserve);
        uint256 y = uint256(c.virtualTokens) - uint256(c.tokensSold);
        uint256 k = x * y;

        uint256 newX = x + usdcForCurve;
        uint256 newY = k / newX;
        tokensOut = y - newY;
        if (tokensOut < minTokensOut) revert SlippageExceeded();
        if (tokensOut == 0) revert InsufficientLiquidity();

        c.realReserve += uint128(usdcForCurve);
        c.tokensSold += uint128(tokensOut);

        if (fee > 0) _sendNative(treasury, fee);
        IERC20(token).safeTransfer(recipient, tokensOut);

        uint256 newPrice = _price(c);
        emit Buy(token, recipient, usdcIn, fee, tokensOut, newPrice);

        if (c.realReserve >= GRADUATION_THRESHOLD) {
            c.graduated = true;
            emit Graduated(token, c.realReserve, c.tokensSold);
        }
    }

    /// @notice Sell tokens for native USDC. Caller must have approved this contract.
    function sell(address token, uint256 tokensIn, uint256 minUSDCOut)
        external
        nonReentrant
        returns (uint256 usdcOut)
    {
        CurveState storage c = curves[token];
        if (!c.initialized) revert NotInitialized();
        if (c.graduated) revert Graduated_();
        if (tokensIn == 0) revert ZeroAmount();
        if (tokensIn > c.tokensSold) revert InsufficientLiquidity();

        uint256 x = uint256(c.virtualUSDC) + uint256(c.realReserve);
        uint256 y = uint256(c.virtualTokens) - uint256(c.tokensSold);
        uint256 k = x * y;

        uint256 newY = y + tokensIn;
        // Ceil division to mirror the buy floor and keep dust inside the curve.
        uint256 newX = (k + newY - 1) / newY;
        uint256 grossUSDCOut = x - newX;
        if (grossUSDCOut > c.realReserve) revert InsufficientLiquidity();

        uint256 fee = (grossUSDCOut * FEE_BPS) / BPS_DENOMINATOR;
        usdcOut = grossUSDCOut - fee;
        if (usdcOut < minUSDCOut) revert SlippageExceeded();

        c.realReserve -= uint128(grossUSDCOut);
        c.tokensSold -= uint128(tokensIn);

        IERC20(token).safeTransferFrom(msg.sender, address(this), tokensIn);
        if (fee > 0) _sendNative(treasury, fee);
        _sendNative(msg.sender, usdcOut);

        uint256 newPrice = _price(c);
        emit Sell(token, msg.sender, tokensIn, usdcOut, fee, newPrice);
    }

    function _sendNative(address to, uint256 amount) internal {
        (bool ok, ) = to.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }

    // -------------------- VIEWS --------------------

    function getPrice(address token) external view returns (uint256) {
        return _price(curves[token]);
    }

    function _price(CurveState memory c) internal pure returns (uint256) {
        if (!c.initialized) return 0;
        uint256 x = uint256(c.virtualUSDC) + uint256(c.realReserve);
        uint256 y = uint256(c.virtualTokens) - uint256(c.tokensSold);
        if (y == 0) return type(uint256).max;
        return (x * 1e18) / y;
    }

    function quoteBuy(address token, uint256 usdcIn) external view returns (uint256 tokensOut, uint256 fee) {
        CurveState memory c = curves[token];
        if (!c.initialized || c.graduated || usdcIn == 0) return (0, 0);
        fee = (usdcIn * FEE_BPS) / BPS_DENOMINATOR;
        uint256 usdcForCurve = usdcIn - fee;
        uint256 x = uint256(c.virtualUSDC) + uint256(c.realReserve);
        uint256 y = uint256(c.virtualTokens) - uint256(c.tokensSold);
        uint256 k = x * y;
        uint256 newX = x + usdcForCurve;
        uint256 newY = k / newX;
        tokensOut = y - newY;
    }

    function quoteSell(address token, uint256 tokensIn) external view returns (uint256 usdcOut, uint256 fee) {
        CurveState memory c = curves[token];
        if (!c.initialized || c.graduated || tokensIn == 0 || tokensIn > c.tokensSold) return (0, 0);
        uint256 x = uint256(c.virtualUSDC) + uint256(c.realReserve);
        uint256 y = uint256(c.virtualTokens) - uint256(c.tokensSold);
        uint256 k = x * y;
        uint256 newY = y + tokensIn;
        uint256 newX = (k + newY - 1) / newY;
        uint256 grossUSDCOut = x - newX;
        fee = (grossUSDCOut * FEE_BPS) / BPS_DENOMINATOR;
        usdcOut = grossUSDCOut - fee;
    }

    function getCurve(address token)
        external
        view
        returns (
            uint256 realReserve,
            uint256 tokensSold,
            uint256 virtualUSDC,
            uint256 virtualTokens,
            address creator_,
            bool graduated,
            bool initialized,
            uint256 price
        )
    {
        CurveState memory c = curves[token];
        return (
            c.realReserve,
            c.tokensSold,
            c.virtualUSDC,
            c.virtualTokens,
            c.creator,
            c.graduated,
            c.initialized,
            _price(c)
        );
    }

    receive() external payable {}
}
