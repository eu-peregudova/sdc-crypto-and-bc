Deployed: [0x94bB112C5Fb2c33623c53EE59C5640Adda216344](https://testnet.snowtrace.io/address/0x94bB112C5Fb2c33623c53EE59C5640Adda216344)

To deploy:

``` bash
npx hardhat ignition deploy ignition/modules/MultiSig.ts --network avalancheFuji --parameters ignition/parameters/fuji-multisig.json
```

Wallet has 3 fixed owners. An owner proposes a payment, but that doesn’t count as a vote. Any 2 owners must approve it before execution. Until then, either signer can take back their vote.

The contract blocks duplicate votes and won’t pay the same proposal twice. One stolen key isn’t enough to steal, but two owners still aren't blocked.
