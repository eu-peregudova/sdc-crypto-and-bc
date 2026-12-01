// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC1967Utils} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Utils.sol";
import {MyTokenV1} from "./MyTokenV1.sol";

contract MyTokenV2 is MyTokenV1 {
    error ProxyAdminOnly(address caller);
    error MaxSupplyBelowCurrentSupply(uint256 maxSupply, uint256 totalSupply);
    error MintCapExceeded(uint256 maxSupply, uint256 requestedSupply);

    uint256 public maxSupply;

    function initializeV2(uint256 newMaxSupply) external reinitializer(2) {
        if (msg.sender != ERC1967Utils.getAdmin()) {
            revert ProxyAdminOnly(msg.sender);
        }
        if (newMaxSupply < totalSupply()) {
            revert MaxSupplyBelowCurrentSupply(newMaxSupply, totalSupply());
        }

        maxSupply = newMaxSupply;
        version = "V2";
    }

    function mint(address to, uint256 amount) external override onlyOwner {
        uint256 requestedSupply = totalSupply() + amount;
        if (requestedSupply > maxSupply) {
            revert MintCapExceeded(maxSupply, requestedSupply);
        }

        _mint(to, amount);
    }
}
