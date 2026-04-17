// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";

contract BondingCurve {
    struct CurveState {
        address token;
        uint256 reserveUSDC;      // USDC in the pool
        uint256 tokensSold;       // tokens sold via curve
        uint256 virtualSupply;    // total supply available on curve
        bool graduated;           // true = migrated to AMM
        address creator;
    }

    mapping(address => CurveState) public curves;
    address public usdcToken;
    address public treasury;

    uint256 public constant BASE_PRICE = 1 * 10**14; // 0.0001 USDC
    uint256 public constant SLOPE = 1 * 10**10;
    uint256 public constant GRADUATION_THRESHOLD = 10000 * 10**18; // 10k USDC

    event Buy(address indexed token, address indexed buyer, uint256 usdcIn, uint256 tokensOut);
    event Sell(address indexed token, address indexed seller, uint256 tokensIn, uint256 usdcOut);
    event Graduated(address indexed token, uint256 reserveUSDC);

    constructor(address _usdcToken, address _treasury) {
        usdcToken = _usdcToken;
        treasury = _treasury;
    }

    function registerToken(address token, address creator) external {
        curves[token] = CurveState({
            token: token,
            reserveUSDC: 0,
            tokensSold: 0,
            virtualSupply: 1_000_000_000 * 10**18, // 1B tokens
            graduated: false,
            creator: creator
        });
    }

    function buy(address token, uint256 usdcIn) external {
        CurveState storage curve = curves[token];
        require(!curve.graduated, "Token already graduated");
        // Logic for linear bonding curve price
        // Simplified for reference
        uint256 tokensOut = (usdcIn * 10**18) / getPrice(token);
        curve.reserveUSDC += usdcIn;
        curve.tokensSold += tokensOut;
        
        // Transfer USDC from user to this contract
        // Mint/Transfer tokens to user
        
        emit Buy(token, msg.sender, usdcIn, tokensOut);
        
        if (curve.reserveUSDC >= GRADUATION_THRESHOLD) {
            _graduate(token);
        }
    }

    function getPrice(address token) public view returns (uint256) {
        CurveState memory curve = curves[token];
        return BASE_PRICE + (SLOPE * curve.tokensSold / 10**18);
    }

    function _graduate(address token) internal {
        curves[token].graduated = true;
        emit Graduated(token, curves[token].reserveUSDC);
        // Migration logic...
    }
}
