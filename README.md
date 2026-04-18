<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />

# Arcforge

**USDC-native meme launchpad on [Arc Testnet](https://testnet.arcscan.app)** — Circle's stablecoin-native L1.

Forge a token · trade on a virtual-reserve bonding curve · graduate at $10k raised.

</div>

---

## Highlights

- **Native USDC end-to-end** — Arc's native currency *is* USDC, so `buy` takes `msg.value`. No ERC-20 approvals, no wrapping, one transaction to trade.
- **Pump.fun-style curve** — constant-product AMM on virtual reserves (6k USDC / 1B tokens). Locks and migrates to a real AMM at 10k USDC raised.
- **Candle + line charts** — live OHLC from on-chain `Buy` / `Sell` events via `lightweight-charts`.
- **IPFS image upload** — drag-and-drop via Pinata, URL fallback.
- **9 passing contract tests** — launch, buy/sell round-trip, slippage, graduation, access control.

## Stack

Solidity 0.8.24 · Hardhat 2 · OpenZeppelin 5 · React 19 · Vite 6 · Tailwind 4 · wagmi v2 · viem 2 · lightweight-charts 5

## Contracts

| Contract           | Purpose                                                                       |
| ------------------ | ----------------------------------------------------------------------------- |
| `MemeToken`        | Fixed-supply ERC-20. All 1B tokens minted to the curve at creation.           |
| `BondingCurve`     | Per-token virtual-reserve AMM. `payable buy`, native-USDC `sell`, graduation. |
| `LaunchpadFactory` | Deploys tokens, charges 1-USDC fee, atomic initial-buy, paginated feed.       |

## Deployed on Arc Testnet

| Contract          | Address                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| BondingCurve      | [`0xfFD97DBC442E9789fD81185FC68191E614e1D409`](https://testnet.arcscan.app/address/0xfFD97DBC442E9789fD81185FC68191E614e1D409) |
| LaunchpadFactory  | [`0x7D1F297fCAD20Cb0dA04Cb9b69B324990a020081`](https://testnet.arcscan.app/address/0x7D1F297fCAD20Cb0dA04Cb9b69B324990a020081) |
| Treasury          | `0x46a0E2101646bCaF8E9466Bb0d2c15061C873A4d`                                                                                 |
| Chain ID          | `5042002`                                                                                                                    |

## Run Locally

```bash
npm install
npm run compile       # solc → artifacts/
npm run test          # 9 passing
npm run export-abis   # artifacts → src/abis/
npm run dev           # http://localhost:3000
```

### Deploy to a local Hardhat node

```bash
npx hardhat node               # terminal 1
npm run deploy:local           # writes src/deployments.ts
npm run export-abis
npm run dev
```

Point MetaMask at `http://127.0.0.1:8545` (chain id `31337`) and import a Hardhat default key.

### Deploy to Arc Testnet

Create `.env`:

```bash
DEPLOYER_PRIVATE_KEY=0x...          # needs testnet USDC from https://faucet.circle.com
ARC_RPC_URL=https://rpc.testnet.arc.network
TREASURY_ADDRESS=0x...              # receives launch + trade fees
VITE_PINATA_JWT=...                 # optional — enables drag-and-drop upload
VITE_PINATA_GATEWAY=https://gateway.pinata.cloud/ipfs
```

Then:

```bash
npm run deploy:arc
npm run export-abis
npm run dev
```

## Bonding-curve math

```text
x = virtualUSDC + realReserve
y = virtualTokens - tokensSold
k = x * y          (initial k = 6000 · 1e18 · 1e9 · 1e18)

buy(msg.value):
  usdcForCurve = msg.value · 0.99                 # 1% fee to treasury
  tokensOut    = y − (k / (x + usdcForCurve))     # floor — curve keeps dust

sell(tokensIn):
  newY         = y + tokensIn
  newX         = ceil(k / newY)                   # ceil — mirrors buy floor
  grossOut     = x − newX
  usdcOut      = grossOut · 0.99

graduate when realReserve ≥ 10,000 USDC → curve locks, migrates to real AMM.
```

## Project layout

```
contracts/              Solidity sources
test/                   Hardhat tests (.cjs)
scripts/                Deploy + ABI export
src/
  abis/                 Exported contract ABIs (auto-generated)
  components/           React UI (CandleChart, Header, ImageUploader, …)
  lib/                  wagmi config, hooks, IPFS, utils
  pages/                Home · Launch · TokenView
  deployments.ts        Current network + addresses (auto-generated)
```

## Credits

Built by [@rakib_hosen01](https://x.com/rakib_hosen01).

## License

MIT
