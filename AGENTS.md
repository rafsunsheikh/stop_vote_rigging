# Stop Vote Rigging - Agent Playbook

## Mission
Build a platform where users store data, get an immutable on-chain proof (hash + CID), and anyone can verify integrity later via the app or blockchain tx ID. Data must be public and non-deletable (permanent availability).

## Architectural Guardrails
- Data is public and permanent; no deletion flows. Do not store private or sensitive information.
- Store content on Arweave (permanent) as primary; keep IPFS CID for compatibility or indexing if useful. On-chain only holds `hash`, `cid`, `timestamp`, `signer`, plus minimal metadata.
- Target an EVM L2 (Base / Polygon / Arbitrum) to keep gas low; keep contracts non-upgradeable unless governance is explicitly required.
- Client signs data; encryption is optional but defaults to plaintext because data is meant to be public.
- Support gasless writes via relayer/paymaster; rate-limit to prevent spam.

## Smart Contract Baseline
- Struct: `{bytes32 dataHash; string cid; uint64 createdAt; address signer;}`.
- Functions: `storeRecord(bytes32 hash, string cid)`, `getRecord(bytes32 hash)`, `recordById(uint256 id)`.
- Emit events for indexing; record block timestamp for auditability.

## Product Flows
- Add Record: user uploads/pastes -> client hashes (encryption skipped by default) -> uploads to Arweave (and pins to IPFS if desired) -> submits tx -> returns tx hash plus shareable verification link.
- Verify: user inputs tx hash or record ID -> read contract -> fetch CID -> recompute hash -> show match/no-match, on-chain timestamp, and signer address.
- Admin: monitor pinning health, relayer spend, abuse/spam signals.

## Security and Privacy
- Data is public by design; block users from uploading PII or regulated data. Warn in UI that content is permanent and cannot be removed.
- Never move private keys server-side; signatures via EIP-191/712.
- Encryption optional (for edge cases), but default experience is plaintext for transparency.
- Keep redundancy: store on Arweave; optional IPFS pinning (Pinata or Web3.Storage) for fast retrieval; alert on pin/unpin or Arweave upload failures.

## Tech Stack Defaults
- Frontend: React plus Next.js, wagmi plus RainbowKit (wallet auth), Tailwind or shadcn/ui.
- Backend (optional): Node or Nest service for pinning, relayer, analytics; Postgres for app metadata.
- Tooling: Hardhat or Foundry for contracts; Tenderly or Blockscout for monitoring; Sentry for app errors.

## Testing Policy
- Every feature implementation must include automated tests added or updated in the same change set.
- Contracts: unit tests for storage/events and integration tests for full record flow (store -> fetch -> hash verify).
- Frontend: component tests for add/verify flows and at least one happy-path e2e that hits a live testnet or mocked RPC.
- Backend/relayer: request/response tests and rate-limit/abuse guards.
- CI must run all test suites; failing tests block merges.

## Delivery Steps (order)
1) Choose testnet chain plus pinning/mirroring providers; record choices in README. Defaults: Base Sepolia or Arbitrum Sepolia for L2; Polygon Amoy if you need wide wallet support.
2) Implement minimal contract plus tests; deploy to chosen testnet; publish ABI/address and block explorer links.
3) Build Add and Verify flows with wallet auth and relayer support (gasless optional).
4) UX for encryption key handling and shareable verification links.
5) Monitoring and alerts for pinning, relayer balance, contract events.
6) Mainnet readiness checklist before go-live: rerun audits/tests, bump env vars to mainnet RPCs, verify new contract addresses in README, and freeze contract if non-upgradeable.

## Environment and Network Config (testnet-first)
- `.env` keys: `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_RPC_URL`, `PINATA_JWT` (or Web3.Storage token), `RELAYER_URL`, `SENTRY_DSN`.
- Hardhat or Foundry networks: `base-sepolia`, `arbitrum-sepolia`, `polygon-amoy`. Include faucet links in README.
- Keep separate deploy artifacts per network (`deployments/<network>/<contract>.json`) and ensure the app loads ABI/address from there.

## Definition of Done (per feature)
- Tests added/updated for the feature (unit plus minimal integration/e2e) and pass locally and in CI.
- Deployed testnet contract address plus ABI documented.
- Verification flow can reproduce hash from CID and flag mismatches.
- UI warns that uploads are public and permanent; optional encryption toggle documented.
- Basic abuse protections (rate-limit/allowlist or CAPTCHA) documented or implemented.

## Collaboration Notes
- Keep instructions concise; prefer links/paths over long dumps.
- Do not delete user data; avoid force resets in git.
- Use `rg` for searches; prefer `apply_patch` for single-file edits.
