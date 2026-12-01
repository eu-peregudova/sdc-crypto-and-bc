import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("MyTokenProxyModule", (m) => {
  const owner = m.getAccount(0);
  const initialSupply = m.getParameter(
    "initialSupply",
    1_000_000n * 10n ** 18n,
  );
  const implementation = m.contract("MyTokenV1");
  const initializationData = m.encodeFunctionCall(
    implementation,
    "initialize",
    [initialSupply],
  );
  const proxy = m.contract("MyTokenProxy", [
    implementation,
    owner,
    initializationData,
  ]);
  const proxyAdminAddress = m.readEventArgument(
    proxy,
    "AdminChanged",
    "newAdmin",
  );
  const proxyAdmin = m.contractAt("IProxyAdmin", proxyAdminAddress);

  return { implementation, proxy, proxyAdmin };
});
