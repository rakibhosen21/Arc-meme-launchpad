// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "./MemeToken.sol";
import "./BondingCurve.sol";

contract LaunchpadFactory {
    address public bondingCurve;
    address public usdcToken;
    uint256 public constant LAUNCH_FEE = 1 * 10**18; // 1 USDC

    event CoinLaunched(address indexed token, string name, string symbol, address creator);

    constructor(address _bondingCurve, address _usdcToken) {
        bondingCurve = _bondingCurve;
        usdcToken = _usdcToken;
    }

    function launchCoin(
        string memory name,
        string memory symbol,
        uint256 supply,
        string memory imageURI,
        uint256 initialBuyUSDC
    ) external returns (address tokenAddress) {
        // 1. Charge fee
        // 2. Deploy token
        MemeToken newToken = new MemeToken(name, symbol, supply, address(this), imageURI);
        tokenAddress = address(newToken);
        
        // 3. Register with curve
        BondingCurve(bondingCurve).registerToken(tokenAddress, msg.sender);
        
        // 4. Initial buy if any
        
        emit CoinLaunched(tokenAddress, name, symbol, msg.sender);
    }
}
