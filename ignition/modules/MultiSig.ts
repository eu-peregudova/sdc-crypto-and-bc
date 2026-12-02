import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";
import { parseEther } from "ethers";

export default buildModule("CourseMultiSigModule", (m) => {
  const acc1 = m.getAccount(0);
  const acc2 = m.getAccount(1);
  const acc3 = m.getParameter<string>("acc3");

  const wallet = m.contract(
    "CourseMultiSig",
    [[acc1, acc2, acc3], 2],
    { from: acc1 },
  );

  const deposit = m.send(
    "FundWallet",
    wallet,
    parseEther("0.05"),
    "0x",
    { from: acc1 },
  );

  const submit = m.call(wallet, "submit", [acc3, parseEther("0.01")], {
    id: "SubmitPayment",
    from: acc1,
    after: [deposit],
  });

  const proposalId = m.readEventArgument(submit, "Submitted", "id");

  const acc1Approval = m.call(wallet, "confirm", [proposalId], {
    id: "acc1Confirms",
    from: acc1,
  });

  const acc2Approval = m.call(wallet, "confirm", [proposalId], {
    id: "acc2Confirms",
    from: acc2,
    after: [acc1Approval],
  });

  m.call(wallet, "execute", [proposalId], {
    id: "ExecutePayment",
    from: acc1,
    after: [acc2Approval],
  });

  return { wallet };
});