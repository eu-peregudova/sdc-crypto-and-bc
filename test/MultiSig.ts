import { expect } from "chai";
import { network } from "hardhat";
import { describe, it } from "mocha";

const { ethers } = await network.connect();
const [acc1, acc2, acc3, outsider, recipient] = await ethers.getSigners();
const owners = [acc1.address, acc2.address, acc3.address];
const amount = ethers.parseEther("0.01");

async function deploy() {
  const w = await ethers.deployContract("CourseMultiSig", [owners, 2], acc1);
  await w.waitForDeployment();
  return w;
}

describe("CourseMultiSig", function () {
  it("stores the owners and threshold; starts without proposals", async function () {
    const w = await deploy();
    expect(await w.threshold()).to.equal(2n);
    expect(await w.proposalCount()).to.equal(0n);
    for (const [i, owner] of owners.entries()) {
      expect(await w.owners(i)).to.equal(owner);
      expect(await w.isOwner(owner)).to.equal(true);
    }
    expect(await w.isOwner(outsider.address)).to.equal(false);
  });

  it("rejects impossible thresholds, duplicate owners and the zero address", async function () {
    const f = await ethers.getContractFactory("CourseMultiSig");
    for (const [list, threshold] of [
      [[], 1], [owners, 0], [owners, 4],
    ] as [string[], number][]) {
      await expect(f.deploy(list, threshold))
        .to.be.revertedWithCustomError(f, "InvalidThreshold");
    }
    for (const bad of [acc1.address, ethers.ZeroAddress]) {
      await expect(f.deploy([acc1.address, bad], 1))
        .to.be.revertedWithCustomError(f, "InvalidOwner").withArgs(bad);
    }
  });

  it("allows anyone to deposit but only owners to operate the wallet", async function () {
    const w = await deploy();
    await expect(outsider.sendTransaction({ to: await w.getAddress(), value: amount }))
      .to.emit(w, "Deposited").withArgs(outsider.address, amount);

    await w.submit(recipient.address, amount);
    const x = w.connect(outsider);
    for (const action of [
      () => x.submit(recipient.address, amount),
      () => x.confirm(0),
      () => x.revoke(0),
      () => x.execute(0),
    ]) {
      await expect(action()).to.be.revertedWithCustomError(w, "NotOwner")
        .withArgs(outsider.address);
    }
  });

  it("rejects invalid payments and nonexistent proposals", async function () {
    const w = await deploy();
    await expect(w.submit(ethers.ZeroAddress, amount))
      .to.be.revertedWithCustomError(w, "InvalidPayment");
    await expect(w.submit(recipient.address, 0))
      .to.be.revertedWithCustomError(w, "InvalidPayment");
    await expect(w.confirm(0))
      .to.be.revertedWithCustomError(w, "UnknownProposal").withArgs(0);
  });

  it("does not count duplicate votes or reuse votes across proposals", async function () {
    const w = await deploy();
    await w.submit(recipient.address, amount);
    await w.submit(recipient.address, amount);
    await w.confirm(0);
    await expect(w.confirm(0))
      .to.be.revertedWithCustomError(w, "AlreadyApproved");
    await expect(w.connect(acc2).revoke(0))
      .to.be.revertedWithCustomError(w, "NotApproved");
    expect((await w.getProposal(0)).approvals).to.equal(1n);
    expect((await w.getProposal(1)).approvals).to.equal(0n);
    expect(await w.approved(1, acc1.address)).to.equal(false);
  });

  it("submits, confirms, revokes, regains quorum and pays exactly once", async function () {
    const w = await deploy();
    const walletAddress = await w.getAddress();
    await acc1.sendTransaction({ to: walletAddress, value: amount });

    await expect(w.submit(recipient.address, amount))
      .to.emit(w, "Submitted").withArgs(0, acc1.address, recipient.address, amount);
    const p = await w.getProposal(0);
    expect(p.recipient).to.equal(recipient.address);
    expect(p.amount).to.equal(amount);
    expect(p.approvals).to.equal(0n);

    await expect(w.confirm(0)).to.emit(w, "Confirmed").withArgs(0, acc1.address);
    await w.connect(acc2).confirm(0);
    await expect(w.connect(acc2).revoke(0))
      .to.emit(w, "Revoked").withArgs(0, acc2.address);
    expect(await w.approved(0, acc2.address)).to.equal(false);
    await expect(w.execute(0))
      .to.be.revertedWithCustomError(w, "TooFewApprovals").withArgs(1, 2);

    await w.connect(acc3).confirm(0);
    const before = await ethers.provider.getBalance(recipient.address);
    await expect(w.execute(0)).to.emit(w, "Executed").withArgs(0, acc1.address);
    expect(await ethers.provider.getBalance(recipient.address)).to.equal(before + amount);
    expect(await ethers.provider.getBalance(walletAddress)).to.equal(0n);
    expect((await w.getProposal(0)).executed).to.equal(true);

    for (const action of [() => w.execute(0), () => w.revoke(0), () => w.confirm(0)]) {
      await expect(action()).to.be.revertedWithCustomError(w, "AlreadyExecuted");
    }
  });

  it("keeps an underfunded payment pending and allows retry after funding", async function () {
    const w = await deploy();
    await w.submit(recipient.address, amount);
    await w.confirm(0);
    await w.connect(acc2).confirm(0);
    await expect(w.execute(0))
      .to.be.revertedWithCustomError(w, "InsufficientBalance").withArgs(0, amount);
    expect((await w.getProposal(0)).executed).to.equal(false);
    expect((await w.getProposal(0)).approvals).to.equal(2n);

    await acc1.sendTransaction({ to: await w.getAddress(), value: amount });
    await expect(w.execute(0)).to.emit(w, "Executed");
  });
});
