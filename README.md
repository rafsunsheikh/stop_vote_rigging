# Stop Vote Rigging — Dev Quickstart

Use this repo with the `AGENTS.md` playbook. Data is public and permanent; do not upload PII.

## Prereqs
- Node 18+ (Node 22 is fine)
- `npm install --legacy-peer-deps` (set `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` to skip browser download on CI/Windows)
- Copy `.env.example` to `.env` and fill RPCs, `PRIVATE_KEY`, and `CONTRACT_ADDRESS` after deploy.

## Useful scripts
- Test contracts: `npm run test:contracts`
- Unit tests (Jest): `npm run test:unit`
- E2E placeholder (Playwright): `npm run test:e2e`
- Deploy: `npm run deploy:<network>` (sepolia, base-sepolia, arbitrum-sepolia, polygon-amoy, or localhost)
- Add record: `npm run record:add -- "<data or path>" "<cid>"`
- Verify record: `npm run record:verify -- <recordId|hash> [optional data to re-hash]`

## Flow (testnet-first)
1) Deploy `RecordStorage` to your testnet: `npm run deploy:base-sepolia` (or other network).
2) Set `CONTRACT_ADDRESS` in `.env`.
3) Upload data to Arweave/IPFS, capture the CID.
4) Add a record on-chain: `npm run record:add -- "plaintext or ./file.txt" "<cid>"`.
5) Verify: `npm run record:verify -- <id>` (or `0xhash`), optionally pass the original data to re-hash and confirm.

## Notes
- Gas reporter: set `GAS_REPORT=true` (and optionally `CMC_API_KEY`) to enable gas reporting.
- Tests must accompany every feature per `AGENTS.md`.
