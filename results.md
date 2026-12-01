# solidity code for:
## ERC20 V1 contract
contracts/MyTokenV1.sol

## Proxy contract
contracts/MyTokenProxy.sol

## ERC20 V2 contract
contracts/MyTokenV2.sol

# Deployment scripts or detailed deployment steps.
deployed with ignition, module definitions are in ignition/modules

# Explorer Links, Screenshots and logs showing:

## Token minting and transfer on V1 proxy
minting: [0x153e729a687f006c17814048ebaa40d6ac625a6aa957af501794764ef9cc439f](https://testnet.snowtrace.io/tx/0x153e729a687f006c17814048ebaa40d6ac625a6aa957af501794764ef9cc439f)
![alt text](img/image-4.png)

transfer: [0xca8aca7ce750bd96750475d999db4059e29869a35055e165da79bd1a405b73dd](https://testnet.snowtrace.io/tx/0xca8aca7ce750bd96750475d999db4059e29869a35055e165da79bd1a405b73dd)
![alt text](img/image-5.png)

## Successful upgrade transaction

[0x8b7a42cf8c2f4786df95dd9fd316d13136e49ee542ac6e3f217eb8f8c72bc980](https://testnet.snowtrace.io/tx/0x8b7a42cf8c2f4786df95dd9fd316d13136e49ee542ac6e3f217eb8f8c72bc980)

![alt text](img/image-3.png)

## Token balances after upgrade

sender
![alt text](img/image.png)

receiver
![alt text](img/image-1.png)

## Output of version() function after upgrade

the execution is described in scripts/token-operations.ts

![alt text](img/image-2.png)
