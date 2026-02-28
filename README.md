# Stop Vote Rigging — Dev & Ops Guide (Base Sepolia)

Data is public and permanent; do not upload PII. Follow `AGENTS.md` guardrails. For the full rebuild/runbook see `docs/REBUILD.md`.

## 1) Prereqs
- Node 18+ (Node 22 OK), npm
- MetaMask configured for Base Sepolia
- Supabase project
- Copy `.env.example` → `.env` (root) and `ui/.env.example` → `ui/.env`
- Install deps: `npm install --legacy-peer-deps` (root) and `cd ui && npm install --legacy-peer-deps`

## 2) Contracts (root)
- Deploy: `npm run deploy:base-sepolia`
- Tests: `npm run test:contracts`, `npm run test:unit`, `npm run test:e2e`
- Verify: `npx hardhat verify --network base-sepolia <contract>`
- Scripts: `npm run record:add -- "<data>" "<cid>"`, `npm run record:verify -- <id>`

Env (root):
- `BASE_SEPOLIA_RPC_URL`, `PRIVATE_KEY`, `CONTRACT_ADDRESS`
- `BASESCAN_API_KEY` (or `ETHERSCAN_API_KEY`)
- Pinata: `PINATA_JWT` (or `PINATA_API_KEY` + `PINATA_API_SECRET`)
- `PIN_SERVER_PORT` (default 3001)
- Supabase (server): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`

## 3) Frontend (ui/)
- Dev: `cd ui && npm run dev` (Vite)
- Env: `VITE_BASE_SEPOLIA_RPC_URL`, `VITE_CONTRACT_ADDRESS`, `VITE_PIN_SERVER_URL` (e.g., `https://<your-pin-server>/api`), `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAIL`
- Features:
  - Auth via Supabase (email/password + roles)
  - Pinata upload (CID auto-fills)
  - Pending results: Presiding officers create pending; pooling agents sign; presiding officer finalizes on-chain when signatures meet expected.
  - Verify by id, view by tx, IPFS links
  - Admin tab: approve users, search directory with location metadata

## 4) Funding & Network
- Get Sepolia ETH: Google faucet.
- Bridge to Base Sepolia: https://bridge.base.org/deposit?network=sepolia (Superbridge) to the same wallet as `PRIVATE_KEY`.

## 5) Storage
- Pinata for files -> CID; only CID + data go on-chain. Upload via UI or Pinata dashboard.

## 6) Roles & Permissions
- Roles: Pooling agents, Presiding officer, Returning officer, District Commission Office, District Election Commission Office, Election Commission HQ.
- Write: Pooling agents & Presiding officer.
- Pending flow: Presiding officer submits pending; pooling agents (same booth) sign; presiding officer finalizes to chain.

## 7) Quick .env examples
Root:
```
BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/<key>
PRIVATE_KEY=<testnet_pk_without_0x>
CONTRACT_ADDRESS=0x...
BASESCAN_API_KEY=<key>
PINATA_JWT=<jwt>
PIN_SERVER_PORT=3001
SUPABASE_URL=https://<project>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service_role>
ADMIN_EMAIL=admin@example.com
```
UI:
```
VITE_BASE_SEPOLIA_RPC_URL=https://base-sepolia.g.alchemy.com/v2/<key>
VITE_CONTRACT_ADDRESS=0x...
VITE_PIN_SERVER_URL=https://<your-pin-server>/api
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon>
VITE_ADMIN_EMAIL=admin@example.com
```

## 8) Pin server
- Start locally: `npm run pin:serve` (root)
- Endpoints: `/api/pin`, `/api/pin-json`, admin `/api/admin/*`, pending `/api/pending*`, scoped search `/api/search/users`.
- Deploy on Render (Node 22) with env above.

## 9) Docs
- Full rebuild/runbook: `docs/REBUILD.md` (includes Supabase tables/RLS, SMTP setup, Render/Vercel deploy, faucets, bridges, roles, pending flow).

## 10) Notes
- Data is public and immutable; warn users.
- Tests are required per `AGENTS.md`.
- Keep UI/Server Supabase configs in the same project; admin email must match exactly.
