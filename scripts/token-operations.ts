import { network } from "hardhat";

const TOKEN_ABI = [
  "event Transfer(address indexed from, address indexed to, uint256 value)",
  "function mint(address to, uint256 amount)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function version() view returns (string)",
];

function requiredEnv(name: string): string {
  if (!process.env[name]) throw new Error(`Environment variable ${name} is required.`);
  return process.env[name]?.trim();
}

const action = process.env.TOKEN_ACTION;

const { ethers } = await network.create({ network: "avalancheFuji" });
const proxyAddress = ethers.getAddress(requiredEnv("TOKEN_PROXY_ADDRESS"));
const token = new ethers.Contract(proxyAddress, TOKEN_ABI, ethers.provider);

async function reportTransaction(
  label: string,
  tx: {
    hash: string;
    wait: () => Promise<{
      status: number | null;
      blockNumber: number;
      logs: readonly {
        address: string;
        topics: readonly string[];
        data: string;
      }[];
    } | null>;
  },
): Promise<void> {
  console.log(`${label} transaction hash: ${tx.hash}`);
  const receipt = await tx.wait();
  if (!receipt || receipt.status !== 1) throw new Error(`${label} transaction ${tx.hash} has no receipt.`);

  console.log(`${label} confirmed in block ${receipt.blockNumber}.`);
  const transferTopic = ethers.id("Transfer(address,address,uint256)");
  const transferLogs = receipt.logs.filter(
    (log) =>
      log.address.toLowerCase() === proxyAddress.toLowerCase() &&
      log.topics[0] === transferTopic,
  );

  for (const log of transferLogs) {
    const event = token.interface.parseLog(log);
    if (!event) {
      throw new Error(`Could not decode a Transfer event in transaction ${tx.hash}.`);
    }

    console.log(
      `Transfer event: ${event.args.from} -> ${event.args.to}, ${ethers.formatUnits(event.args.value, 18)} MTK`,
    );
  }
}

if (action === "version") {
  console.log(`Version: ${await token.version()}`);
} else if (action === "mint" || action === "transfer") {
  const recipient = ethers.getAddress(requiredEnv("TOKEN_TO"));
  const amount = ethers.parseUnits(requiredEnv("TOKEN_AMOUNT"), 18);
  const [signer] = await ethers.getSigners();
  const writableToken = new ethers.Contract(proxyAddress, TOKEN_ABI, signer);

  if (action === "mint") {
    console.log(`Minting ${ethers.formatUnits(amount, 18)} MTK to ${recipient}.`);
    await reportTransaction("Mint", await writableToken.mint(recipient, amount));
  } else {
    console.log(`Transferring ${ethers.formatUnits(amount, 18)} MTK to ${recipient}.`);
    await reportTransaction("Transfer", await writableToken.transfer(recipient, amount));
  }
}
