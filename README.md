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
- `ETHERSCAN_API_KEY`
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
ETHERSCAN_API_KEY=<key>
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





Here’s a concise migration checklist to move everything from **Base Sepolia (84532)** to **Ethereum Sepolia (11155111)**.

---

### 1) Contracts
- In `hardhat.config.ts`, set the default deploy network to `sepolia` (or add/update the `sepolia` block with the new RPC and private key).
- Fund your deployer wallet with Sepolia ETH.
- `npm run deploy:sepolia` (or `npx hardhat run scripts/deploy.ts --network sepolia`).
- Note the **new contract address** and **block number**.

### 2) Explorer / API keys
- Get an **Etherscan API key** (works for Sepolia).
- Update pin server env:
  - `CONTRACT_ADDRESS=<new address>`
  - `ETHERSCAN_API_KEY`
  - `ETHERSCAN_ENDPOINT` → `https://api-sepolia.etherscan.io/api`
- Update UI env:
  - `VITE_CONTRACT_ADDRESS=<new address>`
  - `VITE_ETHERSCAN_API_KEY`
  - `VITE_ETHERSCAN_ENDPOINT` → `https://api-sepolia.etherscan.io/api`

### 3) RPC endpoints
- Choose a Sepolia RPC (e.g., Alchemy/Infura/Ankr public):
  - Pin server: `BASE_SEPOLIA_RPC_URL` (or `RPC_URL`) → point to Sepolia.
  - UI: `VITE_BASE_SEPOLIA_RPC_URL` (or `VITE_RPC_URL`) → point to Sepolia.
- Chain ID: 11155111 (hex `0xaa36a7`). Update any network checks in the UI.

### 4) Frontend changes
- In UI code, network guard should accept chainId 11155111.
- Redeploy the UI (Vercel) with the new env vars.

### 5) Pin server changes
- Ensure `/api/records` and `/api/admin/txlist` now talk to the Sepolia RPC and Etherscan endpoint.
- Redeploy the pin server (Render) with the updated env vars.

### 6) Pending workflow & DB
- Supabase tables remain the same. No schema change needed.
- Optionally reset any cached “last tx” or status messages in the UI after redeploy.

### 7) Wallets & faucets
- Switch MetaMask to **Sepolia**.
- Top up with Sepolia ETH via a faucet for testing.

### 8) Verify contract
- `npx hardhat verify --network sepolia <new_address> "<constructor args if any>"` using your Etherscan key.

### 9) Smoke tests
- Add a record on Sepolia, verify it, and confirm:
  - UI shows the new tx in “View All Records”.
  - Etherscan shows decoded input or event logs.
  - Pending/finalize flow still works.

After these steps, the entire stack will run on Ethereum Sepolia instead of Base Sepolia.
