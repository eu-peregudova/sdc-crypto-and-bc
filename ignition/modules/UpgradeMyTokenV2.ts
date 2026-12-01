import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("UpgradeMyTokenV2Module", (m) => {
  const proxyAddress = m.getParameter("proxyAddress");
  const proxyAdminAddress = m.getParameter("proxyAdminAddress");
  const maxSupply = m.getParameter(
    "maxSupply",
    1_000_101n * 10n ** 18n,
  );

  const proxy = m.contractAt("MyTokenV1", proxyAddress);
  const proxyAdmin = m.contractAt("IProxyAdmin", proxyAdminAddress);
  const implementation = m.contract("MyTokenV2");
  const initializationData = m.encodeFunctionCall(
    implementation,
    "initializeV2",
    [maxSupply],
  );
  
  m.call(
    proxyAdmin,
    "upgradeAndCall",
    [proxy, implementation, initializationData],
    { from: m.getAccount(0) },
  );

  return { proxy, implementation };
});
