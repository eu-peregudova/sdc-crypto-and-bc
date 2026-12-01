// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {ERC20Upgradeable} from "@openzeppelin/contracts-upgradeable/token/ERC20/ERC20Upgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

contract MyTokenV1 is Initializable, ERC20Upgradeable, OwnableUpgradeable {
    string public version;

    constructor() {
        _disableInitializers();
    }

    function initialize(uint256 initialSupply) external initializer {
        __ERC20_init("MyToken", "MTK");
        __Ownable_init(msg.sender);
        version = "V1";
        _mint(msg.sender, initialSupply);
    }

    function mint(address to, uint256 amount) external virtual onlyOwner {
        _mint(to, amount);
    }
}
