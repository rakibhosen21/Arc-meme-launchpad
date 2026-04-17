// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Fixed-supply ERC20 minted in full to the bonding curve at creation.
/// Metadata (description/image) lives on-chain via immutable fields the curve copies
/// from the factory's launch params, so the frontend can render without indexers.
contract MemeToken is ERC20 {
    address public immutable creator;
    address public immutable curve;
    string public imageURI;
    string public description;

    constructor(
        string memory name_,
        string memory symbol_,
        uint256 totalSupply_,
        address creator_,
        address curve_,
        string memory imageURI_,
        string memory description_
    ) ERC20(name_, symbol_) {
        creator = creator_;
        curve = curve_;
        imageURI = imageURI_;
        description = description_;
        _mint(curve_, totalSupply_);
    }
}
