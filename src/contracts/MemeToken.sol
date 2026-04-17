// SPDX-License-Identifier: MIT
pragma solidity ^0.8.30;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MemeToken is ERC20 {
    address public creator;
    string public imageURI;

    constructor(
        string memory name,
        string memory symbol,
        uint256 totalSupply,
        address _creator,
        string memory _imageURI
    ) ERC20(name, symbol) {
        creator = _creator;
        imageURI = _imageURI;
        _mint(_creator, totalSupply * 10 ** decimals());
    }
}
