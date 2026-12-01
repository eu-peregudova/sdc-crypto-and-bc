import { expect } from "chai";
import { network } from "hardhat";
import { describe, it } from "mocha";

const INITIAL_SUPPLY = 1_000_000n * 10n ** 18n;
const MAX_SUPPLY = INITIAL_SUPPLY + 101n * 10n ** 18n;
const V2_MINT_AMOUNT = 1n * 10n ** 18n;
const ADMIN_SLOT =
  "0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103";
const PROXY_ADMIN_ABI = [
  "function upgradeAndCall(address proxy, address implementation, bytes data) payable",
];

describe("MyToken transparent proxy", function () {
  it("keeps token state and updates the stored version on upgrade", async function () {
    const { ethers } = await network.create();
    const [owner, recipient] = await ethers.getSigners();
    const amountToMint = 100n * 10n ** 18n;
    const amountToTransfer = 25n * 10n ** 18n;

    const V1 = await ethers.getContractFactory("MyTokenV1");
    const implementation = await V1.deploy();
    await implementation.waitForDeployment();
    const Proxy = await ethers.getContractFactory("MyTokenProxy");
    const proxy = await Proxy.deploy(
      await implementation.getAddress(),
      owner.address,
      V1.interface.encodeFunctionData("initialize", [INITIAL_SUPPLY]),
    );
    await proxy.waitForDeployment();

    const tokenV1 = V1.attach(await proxy.getAddress());
    expect(await tokenV1.version()).to.equal("V1");

    await tokenV1.mint(owner.address, amountToMint);
    await tokenV1.transfer(recipient.address, amountToTransfer);

    const balancesBeforeUpgrade = [
      await tokenV1.balanceOf(owner.address),
      await tokenV1.balanceOf(recipient.address),
    ];
    const supplyBeforeUpgrade = await tokenV1.totalSupply();
    expect(balancesBeforeUpgrade).to.deep.equal([
      INITIAL_SUPPLY + amountToMint - amountToTransfer,
      amountToTransfer,
    ]);

    const V2 = await ethers.getContractFactory("MyTokenV2");
    const v2Implementation = await V2.deploy();
    await v2Implementation.waitForDeployment();
    const adminStorage = await ethers.provider.send("eth_getStorageAt", [
      await proxy.getAddress(),
      ADMIN_SLOT,
      "latest",
    ]);
    const adminAddress = ethers.getAddress(`0x${adminStorage.slice(-40)}`);
    const proxyAdmin = new ethers.Contract(adminAddress, PROXY_ADMIN_ABI, owner);
    await proxyAdmin.upgradeAndCall(
      await proxy.getAddress(),
      await v2Implementation.getAddress(),
      V2.interface.encodeFunctionData("initializeV2", [MAX_SUPPLY]),
    );

    const tokenV2 = V2.attach(await proxy.getAddress());
    expect([
      await tokenV2.balanceOf(owner.address),
      await tokenV2.balanceOf(recipient.address),
    ]).to.deep.equal(balancesBeforeUpgrade);
    expect(await tokenV2.totalSupply()).to.equal(supplyBeforeUpgrade);
    expect(await tokenV2.version()).to.equal("V2");
    expect(await tokenV2.maxSupply()).to.equal(MAX_SUPPLY);

    await tokenV2.mint(recipient.address, V2_MINT_AMOUNT);
    expect(await tokenV2.totalSupply()).to.equal(MAX_SUPPLY);
    await expect(tokenV2.mint(recipient.address, 1n)).to.be.revertedWithCustomError(
      tokenV2,
      "MintCapExceeded",
    );
  });
});
