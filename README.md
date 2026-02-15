# Stop Vote Rigging — Dev Quickstart

Use this repo with the `AGENTS.md` playbook. Data is public and permanent; do not upload PII.

## Prereqs
- Node 18+ (Node 22 is fine)
- Install deps: `npm install --legacy-peer-deps` (set `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` to skip browser download on CI/Windows)
- Copy `.env.example` to `.env` and fill RPCs, `PRIVATE_KEY`, and `CONTRACT_ADDRESS` after deploy.

## Storage & CIDs
- We use **Pinata** for files. Upload via Pinata UI, copy the returned CID (e.g., `baf...`). That CID is what you store on-chain; the actual file stays in IPFS.

## Funding & Bridging (Base Sepolia)
- Get Sepolia ETH via the **Google faucet** (regular Sepolia).
- Bridge to **Base Sepolia** with **Superbridge** (https://bridge.base.org/deposit?network=sepolia) into the same address as your `.env` `PRIVATE_KEY`.

## API keys (verification)
- Get an **Etherscan API key** from https://etherscan.io (works for BaseScan). Put it in `.env` as `ETHERSCAN_API_KEY=` (or `BASESCAN_API_KEY=`). Verify with:  
  `npx hardhat verify --network base-sepolia <contract_address>`

## Useful scripts
- Test contracts: `npm run test:contracts`
- Unit tests (Jest): `npm run test:unit`
- E2E placeholder (Playwright): `npm run test:e2e`
- Deploy: `npm run deploy:<network>` (sepolia, base-sepolia, arbitrum-sepolia, polygon-amoy, or localhost)
- Add record: `npm run record:add -- "<data or path>" "<cid>"`
- Verify record: `npm run record:verify -- <recordId|hash> [optional data to re-hash]`

## Flow (testnet-first)
1) Deploy `RecordStorage` to Base Sepolia: `npm run deploy:base-sepolia` (or another network).
2) Set `CONTRACT_ADDRESS` in `.env`.
3) Upload data to Pinata, capture the CID.
4) Add a record on-chain: `npm run record:add -- "plaintext or ./file.txt" "<cid>"`.
5) Verify: `npm run record:verify -- <id>` (or `0xhash`), optionally pass the original data to re-hash.
6) View tx on **BaseScan**: open `https://sepolia.basescan.org/tx/<tx_hash>` → Logs tab → see `RecordStored` with `dataHash`, `cid`, `signer`, `createdAt`. To view the file, open an IPFS gateway with the CID (e.g., `https://ipfs.io/ipfs/<cid>`).

## Notes
- Gas reporter: set `GAS_REPORT=true` (and optionally `CMC_API_KEY`) to enable gas reporting.
- Tests must accompany every feature per `AGENTS.md`.
