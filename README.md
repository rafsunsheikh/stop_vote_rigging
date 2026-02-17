# Stop Vote Rigging — Dev & UI Guide (Base Sepolia)

Data is public and permanent; do not upload PII. Follow `AGENTS.md` for guardrails.

## 1) Prereqs
- Node 18+ (Node 22 OK)
- Install deps: `npm install --legacy-peer-deps` (root) and `cd ui && npm install --legacy-peer-deps`
- Copy `.env.example` to `.env` (root) and `ui/.env.example` to `ui/.env`

## 2) Env (root)
Required:
- `BASE_SEPOLIA_RPC_URL` (Base Sepolia RPC, HTTPS)
- `PRIVATE_KEY` (testnet-only, no 0x needed)
- `CONTRACT_ADDRESS` (after deploy)
- `BASESCAN_API_KEY` or `ETHERSCAN_API_KEY` (for verification)
- Pinata creds: `PINATA_JWT` (preferred) or `PINATA_API_KEY` + `PINATA_API_SECRET`
- `PIN_SERVER_PORT` (default 3001)

Optional: other RPCs, `GAS_REPORT`, `CMC_API_KEY`, Playwright vars.

## 3) Funding (Base Sepolia)
- Get Sepolia ETH via the Google faucet (L1 Sepolia).
- Bridge to Base Sepolia using Superbridge: https://bridge.base.org/deposit?network=sepolia (send to the same address as `PRIVATE_KEY`).

## 4) Storage & CIDs
- Use **Pinata**. You can:
  - Start the pin server (below) and upload from the UI (CID auto-fills), or
  - Upload manually in Pinata UI and paste the CID (`baf...`). CID + hash go on-chain; file stays on IPFS.

## 5) API Key
- Create an **Etherscan** key at https://etherscan.io (works on BaseScan). Put in `.env` as `BASESCAN_API_KEY=` (or `ETHERSCAN_API_KEY=`). Verify with:  
  `npx hardhat verify --network base-sepolia <contract_address>`

## 6) Core Scripts (root)
- Test contracts: `npm run test:contracts`
- Unit tests: `npm run test:unit`
- E2E placeholder: `npm run test:e2e`
- Deploy: `npm run deploy:base-sepolia`
- Add record: `npm run record:add -- "<data or path>" "<cid>"`
- Verify record: `npm run record:verify -- <recordId|hash> [optional data to re-hash]`
- Start pin server (Pinata uploader API): `npm run pin:serve`

## 7) Flow (Testnet-first, Base Sepolia)
1) Deploy `RecordStorage`: `npm run deploy:base-sepolia`.
2) Set `CONTRACT_ADDRESS` in `.env`.
3) Upload to Pinata, get CID (UI upload or manual).
4) Add record: `npm run record:add -- "plaintext or ./file.txt" "<cid>"`.
5) Verify: `npm run record:verify -- <id>` (or hash), optionally pass original data to re-hash.
6) Inspect tx on BaseScan Sepolia: `https://sepolia.basescan.org/tx/<tx_hash>` → Logs tab → `RecordStored` shows `dataHash`, `cid`, `signer`, `createdAt`. Fetch file via IPFS gateway `https://ipfs.io/ipfs/<cid>`.

## 8) Frontend (Vite React UI)
- Location: `ui/`
- Env: set `VITE_BASE_SEPOLIA_RPC_URL`, `VITE_CONTRACT_ADDRESS`, optional `VITE_PIN_SERVER_URL` (defaults to `/api/pin`), plus **auth**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `ui/.env`
- Run dev server: `cd ui && npm run dev`
- Features: connect wallet (MetaMask), sign up / sign in (Supabase email/password), upload file to Pinata (CID auto-fills), add record (plaintext JSON + CID), verify by id, view by tx, and open IPFS links. Tx links point to BaseScan Sepolia.

## 9) Quick .env example (Base Sepolia)
```
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/<key>
PRIVATE_KEY=<testnet_pk_without_0x>
CONTRACT_ADDRESS=0x...
BASESCAN_API_KEY=<your_key>
PINATA_JWT=<your_pinata_jwt>
PINATA_API_KEY=
PINATA_API_SECRET=
PIN_SERVER_PORT=3001
```

## 10) Notes
- Gas reporter: set `GAS_REPORT=true` (and `CMC_API_KEY` for USD).
- Tests must accompany every feature per `AGENTS.md`.
