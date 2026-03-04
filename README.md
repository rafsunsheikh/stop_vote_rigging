# IntegriVote — Overview & Quick Start (Ethereum Sepolia)

Plain‑English guide for product owners, testers, and new engineers. Data is **public and permanent**; never store private/regulated info.

## What IntegriVote does
- Collects polling‑station results, hashes + CIDs them, and anchors them on Ethereum Sepolia for tamper‑evidence.
- Uses a **multi‑signature workflow**: presiding officer submits; pooling agents sign; only then is the record finalized on‑chain.
- Anyone can later view records by TX hash, filter by location, and see summaries.

## Live components (current)
- **Network:** Ethereum Sepolia (chainId 11155111)  
- **Contract:** `0x4260fe2d1a7A9508e9EEb2FcBfc04b111Bdb0C9f`
- **Frontend:** Vercel (ui/) — role‑based UI, add/verify/view, summaries, party management.
- **Pin server:** Express (server/pin.js) on Render — uploads to Pinata, talks to Supabase, exposes `/api` (pending/approved/txlist/admin).
- **Supabase:** Auth + tables `pending_results`, `approved_results`, `political_parties`, `constituency_parties`.

### Roles (what each can do)
- **Presiding officer:** Submit results (pending), finalize after enough agent signatures.
- **Pooling agent:** Sign pending results for their booth.
- **Returning officer:** View/local scope at constituency.
- **District / District Election Office:** District scope.
- **EC Office HQ:** Full read.
- **Visitor:** Read‑only, public data.
- **Admin (email in env):** Approve/reject users, manage parties & assignments.

## Quick demo flow (happy path)
1) Admin approves a presiding officer + pooling agents for a booth.
2) Presiding officer uploads the scanned sheet to Pinata via the UI (CID auto‑filled).
3) Presiding officer submits a pending result (sets expected agent signatures).
4) Pooling agents sign. Once signatures ≥ expected, presiding officer finalizes → on‑chain TX.
5) Anyone can view: View All / View Local / View by Tx; summaries show totals and per‑party votes.

## Tech stack (high level)
- **Frontend:** React 19, Vite, TypeScript, ethers v6, Supabase JS.
- **Backend (pin server):** Node/Express, Multer, node-fetch, Supabase JS, Pinata.
- **Contracts/tooling:** Hardhat + ethers v6, TypeChain, TS.
- **Tests:** Hardhat tests, Jest (ts-jest), Playwright (e2e), solidity-coverage, gas-reporter.

## Environment keys (fill these)
Root `.env` (server + contracts):
- `SEPOLIA_RPC_URL` (or `RPC_URL`) — Sepolia RPC (Alchemy/Infura/etc.)
- `PRIVATE_KEY` — deployer key (0x… without quotes)
- `CONTRACT_ADDRESS` — current: `0x4260fe2d1a7A9508e9EEb2FcBfc04b111Bdb0C9f`
- `ETHERSCAN_API_KEY`, `ETHERSCAN_ENDPOINT=https://api-sepolia.etherscan.io/api`
- Pinata: `PINATA_JWT` (or `PINATA_API_KEY`, `PINATA_API_SECRET`)
- Supabase (server): `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_EMAIL`
- `PIN_SERVER_PORT` (default 3001)

Frontend `ui/.env`:
- `VITE_SEPOLIA_RPC_URL` — same RPC
- `VITE_CONTRACT_ADDRESS` — same as above
- `VITE_PIN_SERVER_URL` — e.g. `https://<your-pin-server>/api`
- `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
- `VITE_ADMIN_EMAIL`
- `VITE_ETHERSCAN_API_KEY`, `VITE_ETHERSCAN_ENDPOINT=https://api-sepolia.etherscan.io/api`

## Setup in 10 minutes (workstation)
1) **Install:** Node 18+ (22 OK), npm.  
2) **Clone:** `git clone <repo>`  
3) **Install deps:**  
   - root: `npm install --legacy-peer-deps`  
   - frontend: `cd ui && npm install --legacy-peer-deps`
4) **Env files:** copy `.env.example` → `.env`; `ui/.env.example` → `ui/.env`; fill values above.
5) **Run locally:**  
   - Pin server: `npm run pin:serve` (from root).  
   - Frontend: `cd ui && npm run dev` → open http://localhost:5173.
6) **Wallet:** set MetaMask to **Ethereum Sepolia**; ensure test ETH.

## Deploy / Ops (short)
- **Smart contract:** `npm run deploy:sepolia` (updates address; also update envs/Vercel/Render). Verify: `npx hardhat verify --network sepolia <addr>`.
- **Pin server (Render):** build `npm install`; start `node server/pin.js`; Node 22. Set envs above.
- **Frontend (Vercel):** framework Vite; build `npm run build`; output `dist`; set `VITE_*` envs above.
- **Supabase:** create project; tables as listed; enable RLS with policies that allow server (service_role) full access and authenticated reads; admin email for party writes.

## Key endpoints (pin server)
- Public: `/api/pin`, `/api/pin-json`, `/api/pending`, `/api/pending/sign`, `/api/pending/finalize`, `/api/approved` (filters), `/api/txlist`.
- Admin: `/api/admin/pending-users`, `/api/admin/users`, `/api/admin/approve`, `/api/admin/txlist`.

## Data model (off-chain)
- `pending_results`: data JSON, cid, presiding_email, expected_agents, signed_agents[], status, tx_hash, location fields.
- `approved_results`: finalized copies.
- `political_parties`: name, acronym, symbol_description.
- `constituency_parties`: division/district/constituency → party_id (unique per combo).

## Safety reminders
- Everything is public/immutable once finalized; warn users before upload.
- Keep UI and server pointed at the **same** Supabase project; admin email must match exactly.
- Use service_role key **only** on the server (Render), never in the browser.

## Need more depth?
See `docs/REBUILD.md` for a step‑by‑step rebuild (Supabase tables, RLS, SMTP, Render/Vercel, faucets, troubleshooting).
