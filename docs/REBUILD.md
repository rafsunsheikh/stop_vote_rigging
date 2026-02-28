# Stop Vote Rigging — Rebuild & Operations Runbook

Use this when standing up the stack from scratch (new region, after outage, or handoff). Keep sensitive keys out of version control.

## 1) Architecture Recap
- Smart contract (Base Sepolia): stores plaintext `data` + `cid`, timestamp, signer. Immutable.
- Files on IPFS via Pinata; only CID is on-chain.
- Supabase: auth (email/password) + role metadata + pending results table.
- Pin server (Express on Render): uploads to Pinata; admin directory; scoped search; pending-results API.
- Frontend: Vite React (Vercel) with wallet connect, role-based UX, pending workflow.

## 2) Recreate Environment
1) Clone repo  
   ```
   git clone <repo>
   npm install --legacy-peer-deps
   cd ui && npm install --legacy-peer-deps
   ```
2) Copy env templates  
   - `.env.example` → `.env` (root)  
   - `ui/.env.example` → `ui/.env`

## 3) Supabase Setup
1) Create project.
2) API keys (Settings → API):
   - Project URL: `https://<project>.supabase.co`
   - Anon key: use in UI (`VITE_SUPABASE_ANON_KEY`)
   - Service role key: use on server (`SUPABASE_SERVICE_ROLE_KEY`)
3) Auth:
   - Enable email/password.
   - SMTP: either use Supabase default (rate-limited) or set custom SMTP (e.g., Gmail app password) under Auth → SMTP.
4) Tables:
   ```sql
   create table if not exists pending_results (
     id uuid primary key default gen_random_uuid(),
     data text not null,
     cid text not null,
     division text,
     district text,
     constituency text,
     booth text,
     presiding_email text not null,
     expected_agents int not null,
     signed_agents text[] default array[]::text[],
     status text default 'pending',
     tx_hash text,
     created_at timestamptz default now()
   );
   alter table pending_results enable row level security;
   -- Minimal policies (adjust as needed)
   create policy "presiding insert" on pending_results for insert to authenticated with check (auth.email() = presiding_email);
   create policy "presiding view own" on pending_results for select to authenticated using (auth.email() = presiding_email);
   create policy "agents update booth" on pending_results for update to authenticated using (booth = current_setting('request.jwt.claims')::json->>'booth');
   ```
   (You can temporarily disable RLS during bring-up.)
5) Admin email: choose one (e.g., `admin@example.com`) and use it in both UI and server envs.

## 4) Pinata
- Get JWT (recommended) or API key/secret.
- No webhooks needed. Keep keys in env only.

## 5) Blockchain / Wallet
- Use MetaMask; add Base Sepolia:
  - Network name: Base Sepolia
  - RPC: https://base-sepolia.g.alchemy.com/v2/<key> (or other provider)
  - Chain ID: 84532
  - Explorer: https://sepolia.basescan.org
- Faucet: Google Sepolia faucet (L1) then bridge via Superbridge https://bridge.base.org/deposit?network=sepolia to the same address.

## 6) Contracts
- Deploy from root:
  ```
  npm run deploy:base-sepolia
  ```
  Record address -> set `CONTRACT_ADDRESS` in root `.env` and `VITE_CONTRACT_ADDRESS` in `ui/.env`.
- Verify:
  ```
  npx hardhat verify --network base-sepolia <contract_address>
  ```

## 7) Pin Server (Render)
1) Repo path: root of this project (or split to a pin-server repo containing `server/pin.js` and package.json).  
2) Render settings:
   - Runtime: Node 22
   - Build command: `npm install`
   - Start command: `node server/pin.js`
3) Env vars:
   - `PORT` (Render sets), `PIN_SERVER_PORT` (optional)
   - `PINATA_JWT` (or API key/secret)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_EMAIL`
4) After deploy, base URL example: `https://<your-pin-server>/api`

## 8) Frontend (Vercel)
1) Project root: `ui/`
2) Build command: `npm run build`
3) Output: `dist`
4) Env:
   - `VITE_BASE_SEPOLIA_RPC_URL`
   - `VITE_CONTRACT_ADDRESS`
   - `VITE_PIN_SERVER_URL` (e.g., `https://<your-pin-server>/api`)
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_EMAIL`
5) Redeploy after any env change.

## 9) SMTP via Gmail (optional quick setup)
- Enable 2FA on Gmail.
- Create App Password (Google Account → Security → App Passwords).
- In Supabase Auth → SMTP:
  - Host: `smtp.gmail.com`
  - Port: 587 (TLS)
  - User: your Gmail
  - Password: the app password
  - From: same Gmail

## 10) Roles & Location Model
- Roles: Pooling agents, Presiding officer, Returning officer, District Commission Office, District Election Commission Office, Election Commission HQ.
- Location depth by role:
  - Pooling agents / Presiding officer → booth
  - Returning officer → constituency
  - District offices → district
  - HQ → none
- Bangladesh data: 8 divisions, 64 districts, constituencies auto-named `<district>-<n>`, 40 booths per constituency (`ui/src/data/locations.ts`).

## 11) Pending Result Flow
1) Presiding officer submits pending (data + CID + expected agent count).
2) Pooling agents (same booth) sign the pending.
3) When signatures meet expected, presiding officer finalizes on-chain; tx hash stored back in pending_results.

## 12) Admin & Search
- Admin: approve users, list users by filters, see locations.
- Scoped search: District offices see their district; Returning officers see their constituency; others self.

## 13) Local Commands
- Root: `npm run pin:serve` (pin server), tests, deploy scripts.
- UI: `npm run dev`, `npm run build`.

## 14) Incident / Rebuild Checklist
- Confirm Supabase keys (URL + anon + service_role) match across UI and server.
- Confirm ADMIN_EMAIL matches on both.
- Check Render logs for `/api/pending` or `/api/admin/users` if 401/500.
- Ensure `pending_results` exists and RLS not blocking service_role.
- Verify contract address in both envs; wallet on Base Sepolia funded.
- If email limits hit, add custom SMTP or wait for reset.

## 15) Security Notes
- Everything is public; warn users not to upload PII.
*- Keep service_role only on server (Render), never in UI.*
*- Rotate app passwords / JWTs if leaked; redeploy with new envs.*
