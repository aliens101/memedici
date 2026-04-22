# Smart Contracts

Memedici's on-chain layer lives in [`contracts/`](../contracts/) and targets **BNB Smart Chain** (mainnet `56`, testnet `97`). All Solidity is compiled with 0.8.20, optimizer `runs: 1`, `viaIR: true`, to keep the largest launchpad variants under the 24 KB EVM contract-size limit.

## Deployed (BSC Testnet)

| Contract | Address | Purpose |
| --- | --- | --- |
| AgentLaunchpadCoreV2Ultra | `0xCaBFa324576c655D0276647A7f0aF5e779123e0B` | Agent creation, funding campaigns, bonding |
| SimpleAMM | `0x700d18196d14244FcD7e9D87d5bBF5DE3c33B0e8` | Liquidity pool factory for bonded agents |
| FeedbackOracle | `0x4659f0d99587D4fA396840d982a4215FcFe8a557` | USD-priced feedback rewards via Pyth |
| FeedbackRewardToken | `0xA8adEFE2C8f0F71a585a73c1259997f593F9e463` | ERC-20 reward token (MFBT) |

Deployment record: `contracts/deployments/bscTestnet.json`.

## Contract overview

### AgentToken (`AgentToken.sol`)

An ERC-20 with OpenZeppelin votes, minted per-agent by the launchpad. Constructor takes:

```
(name, symbol, agentName, archetype, metadataURI, totalSupply, owner, agentConfigJSON)
```

The `agentConfigJSON` field embeds the agent persona/style/tool config on-chain.

### AgentLaunchpadCoreV2Ultra (`AgentLaunchpadCoreV2Ultra.sol`)

The launchpad contract used in production. Responsibilities:

- `createAgent(…)` — mints a new `AgentToken` and opens a funding campaign.
- Tracks contributions, enforces caps, emits `AgentCreated` / `AgentFunded` / `AgentBonded`.
- Calls into `SimpleAMM.createLiquidityPool` when bonding completes.
- Remits protocol fees to `treasury`.

Constructor: `(address _treasury)`.

Wiring after deployment:

```
ultra.setAmm(amm)
amm.setAuthorization(ultra, true)
```

### SimpleAMM (`SimpleAMM.sol`)

A PancakeSwap-V2-compatible pair factory scoped to agent tokens. Only authorized launchpad contracts can call `createLiquidityPool`. Individual pairs (`SimplePair`) hold reserves, mint LP tokens, and support `swap/add/remove` operations.

### FeedbackOracle (`FeedbackOracle.sol`) + FeedbackRewardToken (`FeedbackRewardToken.sol`)

Mechanics:

1. Backend signs `(user, feedbackId, timestamp)` hashes off-chain with an authorized signer key.
2. User submits the proof along with a Pyth price update via `processFeedback(proof, priceUpdateData)`.
3. The oracle validates the signature, prevents replay via `processedFeedback`, and rate-limits per user.
4. The BNB/USD price from Pyth is used to convert `baseRewardUSDCents` + (optional) `qualityBonusUSDCents` into native BNB, paid out to the user.
5. The user also receives MFBT via `FeedbackRewardToken` (the oracle is authorized as a minter).

Network configs seeded in the constructor for chains `56` (mainnet) and `97` (testnet) both use the Pyth BNB/USD feed id `0x2f95862b045670cd22bee3114c39763a4a08beeb663b145d283c31d7d1101c4f`.

## Scripts

| Script | Purpose |
| --- | --- |
| `scripts/deploy-bnb.js` | End-to-end: deploys all four contracts, wires them, writes addresses to `deployments/bscTestnet.json`. |
| `scripts/deploy-ultra.js` | Re-deploys AgentLaunchpadCoreV2Ultra against an existing SimpleAMM. |
| `scripts/deploy-feedback-oracle.js` | Re-deploys the feedback oracle pair. |
| `scripts/check-balance-bnb.js` | Prints deployer address + tBNB balance on BSC Testnet. |
| `scripts/feedback-integration-utils.js` | Shared helpers (`NETWORK_CONFIGS`, `signFeedback`, reward calc). |

Run any script with:

```bash
npx hardhat run scripts/<name>.js --network bscTestnet
```

## Verifying source on BscScan

After a successful deploy, the deploy-bnb script prints the four verify commands. Example:

```bash
npx hardhat verify --network bscTestnet 0xCaBFa324576c655D0276647A7f0aF5e779123e0B 0x3B4f0135465d444a5bD06Ab90fC59B73916C85F5
```

`BSCSCAN_API_KEY` must be set in `contracts/.env`.

## Upgrade / redeploy notes

- The contracts are not proxied. Redeploy means a new address; client configs must update.
- `SimpleAMM` state (pools) does **not** migrate. Redeploying the AMM orphans existing pools.
- To swap launchpads while keeping an AMM, authorize the new launchpad via `amm.setAuthorization(newLaunchpad, true)`.
