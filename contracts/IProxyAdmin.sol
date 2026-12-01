// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IProxyAdmin {
    function upgradeAndCall(
        address proxy,
        address implementation,
        bytes calldata data
    ) external payable;
}
