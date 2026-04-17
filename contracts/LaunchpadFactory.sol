// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {MemeToken} from "./MemeToken.sol";
import {BondingCurve} from "./BondingCurve.sol";

/// @notice Deploys MemeTokens, registers them on the BondingCurve, collects a
/// flat native-USDC launch fee, and optionally performs the creator's initial
/// buy — all atomically. On Arc, `msg.value` is denominated in native USDC.
contract LaunchpadFactory is Ownable {
    BondingCurve public immutable curve;

    uint256 public launchFee = 1e18; // 1 USDC (native, 18dp)
    address public treasury;

    address[] public allTokens;
    mapping(address token => TokenInfo) public tokenInfo;

    struct TokenInfo {
        address creator;
        uint96 launchedAt;
        string name;
        string symbol;
        string imageURI;
        string description;
    }

    event CoinLaunched(
        address indexed token,
        address indexed creator,
        string name,
        string symbol,
        string imageURI,
        string description,
        uint256 initialBuyUSDC
    );
    event LaunchFeeUpdated(uint256 fee);
    event TreasuryUpdated(address treasury);

    error EmptyString();
    error InsufficientFee();
    error TransferFailed();

    constructor(address curve_, address treasury_) Ownable(msg.sender) {
        curve = BondingCurve(payable(curve_));
        treasury = treasury_;
    }

    function setLaunchFee(uint256 fee) external onlyOwner {
        launchFee = fee;
        emit LaunchFeeUpdated(fee);
    }

    function setTreasury(address treasury_) external onlyOwner {
        treasury = treasury_;
        emit TreasuryUpdated(treasury_);
    }

    /// @notice Launch a new meme token.
    /// @dev msg.value must equal `launchFee + desiredInitialBuy`. Any excess
    /// above the launch fee is used as the creator's initial buy on the curve.
    function launchCoin(
        string calldata name,
        string calldata symbol,
        string calldata imageURI,
        string calldata description
    ) external payable returns (address tokenAddress) {
        if (bytes(name).length == 0 || bytes(symbol).length == 0) revert EmptyString();
        if (msg.value < launchFee) revert InsufficientFee();

        uint256 supply = uint256(curve.VIRTUAL_TOKENS());

        MemeToken token = new MemeToken(
            name,
            symbol,
            supply,
            msg.sender,
            address(curve),
            imageURI,
            description
        );
        tokenAddress = address(token);

        if (launchFee > 0) {
            (bool ok, ) = treasury.call{value: launchFee}("");
            if (!ok) revert TransferFailed();
        }

        curve.registerToken(tokenAddress, msg.sender);

        uint256 initialBuy = msg.value - launchFee;
        if (initialBuy > 0) {
            curve.buyFor{value: initialBuy}(msg.sender, tokenAddress, 0);
        }

        tokenInfo[tokenAddress] = TokenInfo({
            creator: msg.sender,
            launchedAt: uint96(block.timestamp),
            name: name,
            symbol: symbol,
            imageURI: imageURI,
            description: description
        });
        allTokens.push(tokenAddress);

        emit CoinLaunched(tokenAddress, msg.sender, name, symbol, imageURI, description, initialBuy);
    }

    function allTokensLength() external view returns (uint256) {
        return allTokens.length;
    }

    function tokensPaged(uint256 offset, uint256 limit) external view returns (address[] memory page) {
        uint256 total = allTokens.length;
        if (offset >= total) return new address[](0);
        uint256 end = offset + limit;
        if (end > total) end = total;
        page = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) {
            page[i - offset] = allTokens[total - 1 - i];
        }
    }
}
