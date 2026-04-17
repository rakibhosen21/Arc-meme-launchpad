<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Arcforge

A USDC-native meme-coin launchpad for [Arc Testnet](https://testnet.arcscan.app) — Circle's stablecoin-native L1. Forge a token, trade it on a virtual-reserve bonding curve, graduate at $10k raised. All denominated in native USDC.

## Highlights

- **Native USDC end-to-end** — Arc's native currency is USDC, so `buy` takes `msg.value`. **No ERC20 approvals, no wrapping, one click to trade.**
- **Pump.fun-style curve** — constant-product AMM on virtual reserves (6k USDC / 1B tokens). Curve locks and migrates to a real AMM when 10k USDC is raised.
- **IPFS image upload** — drag-and-drop via Pinata (with URL fallback).
- **9 passing contract tests** covering launch, buy/sell round-trip, slippage, graduation, access control.

## Stack

Solidity 0.8.24 · Hardhat · OpenZeppelin 5 · React 19 · Vite 6 · Tailwind 4 · wagmi v2 · viem 2

## Contracts

| Contract           | Purpose                                                                      |
| ------------------ | ---------------------------------------------------------------------------- |
| `MemeToken`        | Fixed-supply ERC20. All 1B tokens minted to the curve at creation.           |
| `BondingCurve`     | Per-token virtual-reserve AMM, `payable buy`, native-USDC `sell`, graduation |
| `LaunchpadFactory` | Deploys tokens, charges 1-USDC fee, atomic initial-buy, paginated feed       |

## Run Locally

```bash
npm install
npm run compile       # solc → artifacts/
npm run test          # 9 passing
npm run export-abis   # artifacts → src/abis/
```

### Against a local Hardhat node

```bash
npx hardhat node               # terminal 1
npm run deploy:local           # writes src/deployments.ts
npm run export-abis
npm run dev                    # http://localhost:3000
```

Point MetaMask at `http://127.0.0.1:8545` (chain id 31337) and import a Hardhat default key.

### Against Arc Testnet

1. Copy `.env.example` → `.env`, set `DEPLOYER_PRIVATE_KEY` (needs testnet USDC from the [Circle faucet](https://faucet.circle.com)).
2. `npm run deploy:arc && npm run export-abis && npm run dev`

### IPFS image upload (optional)

Get an upload-only JWT at [pinata.cloud](https://pinata.cloud), then:

```bash
echo 'VITE_PINATA_JWT=<your-jwt>' >> .env
```

Without it, the Launch page falls back to a plain URL input.

## Bonding-curve math

```
x = virtualUSDC + realReserve
y = virtualTokens - tokensSold
k = x * y        (initial k = 6000 * 1e9 * 1e18)

buy(msg.value):
  usdcForCurve = msg.value * 0.99           # 1% fee to treasury
  tokensOut    = y - (k / (x + usdcForCurve))  # floor — curve keeps dust

sell(tokensIn):
  newY = y + tokensIn
  newX = ceil(k / newY)                     # ceil — mirrors buy floor
  grossUSDCOut = x - newX
  usdcOut = grossUSDCOut * 0.99
```

## License

MIT.
