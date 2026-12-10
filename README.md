# Stop Vote Rigging (IntegriVote)

A learning project that tries to make it harder to change a polling station's vote count after it has been counted. The app is called IntegriVote.

Project page: https://rafsunsheikh.github.io/stop_vote_rigging/

> Status: a working prototype on a test network. It has known security gaps (listed below) and must not be used for a real election. It is not made by, linked to or endorsed by the Bangladesh Election Commission or any other election body.

## The problem

In many countries, including Bangladesh, people vote on paper. At each polling station the ballots are counted by hand and the presiding officer writes the totals on a result sheet. Agents from the parties watch the count and sign the sheet.

The risky part comes next. The sheet travels up through the returning officer to the central tally, and at any step a number can be changed, a sheet can be swapped, or a total can be typed in wrong. By the time the final result is announced, it is hard for anyone to check it against what was counted at the station.

Example: a booth counts 412 votes for Party A. If that becomes 512 somewhere on the way to the tally, nobody outside the chain of officials can easily spot it.

## The idea

Record each booth's result at the moment it is counted, in a place where it cannot be quietly changed later, and only after the people who watched the count have agreed to it.

1. **Result sheet to IPFS.** The presiding officer types the booth result into the app and uploads a scan or photo of the signed paper sheet. A small server sends the file to IPFS through Pinata and gets back a content ID (CID). The CID is a fingerprint of the file: if one pixel of the scan changes, the CID changes.
2. **Polling agents approve.** The result waits as "pending". The officer sets how many polling agents must approve it (for example 2). Each agent signs in and approves it for their own booth.
3. **Record on Ethereum Sepolia.** When enough agents have approved, the officer sends one transaction from their MetaMask wallet to a small smart contract. The contract stores the result as text, the CID, the sender's address and the time. After that it cannot be edited or deleted.
4. **Anyone can check.** Anyone can look up a record by its transaction hash, filter results by division, district, constituency and booth, and see totals and vote share charts.

## What is in this repository

| Folder | What it is |
| --- | --- |
| `contracts/` | `RecordStorage.sol`, the smart contract (Solidity 0.8.24). |
| `scripts/` | Hardhat scripts to deploy the contract and to add or read a record. |
| `test/` | Contract tests (Hardhat, Mocha and Chai). |
| `server/` | The pin server (`pin.js`, Node and Express): uploads to Pinata, keeps pending and approved results in Supabase, and checks roles. It has its own `package.json` so it can be deployed alone. It was earlier published as a separate repository, `ipfs_pin_server`; it is the same code. |
| `ui/` | The web app (React 19, Vite, TypeScript, ethers v6, Supabase JS). |
| `mobile/` | An early Expo (React Native) app with the same main screens. It is a first draft and has not been run for this release. |
| `__tests__/` | Unit tests (Jest), including a test of the pin server's sign-in checks. |
| `docs/` | The project page (`index.html`) and `REBUILD.md`, a longer step by step guide to setting up Supabase, Render and Vercel. |

## Run it on your computer

You need Node 20.19 or newer (the web app uses Vite 7, which needs it; tested with Node 24) and npm.

```bash
git clone https://github.com/rafsunsheikh/stop_vote_rigging.git
cd stop_vote_rigging
npm install --legacy-peer-deps
cd ui && npm install --legacy-peer-deps && cd ..
```

### Tests (no accounts needed)

```bash
npx hardhat test --network hardhat   # contract tests: 2 passing
npx jest                             # unit tests: 10 passing
```

Both run fully on your computer. The contract tests use Hardhat's built-in test chain, not a public network.

### A local chain and the web app

```bash
npx hardhat node                                         # terminal 1: local chain on 127.0.0.1:8545
npx hardhat run scripts/deploy.ts --network localhost    # terminal 2: prints the contract address
```

Copy `ui/.env.example` to `ui/.env`, set `VITE_SEPOLIA_RPC_URL=http://127.0.0.1:8545` and `VITE_CONTRACT_ADDRESS` to the printed address, then:

```bash
cd ui && npm run dev
```

Without Supabase the app shows only the sign up and sign in screen. To get past it you need the services below.

### What the full system needs

| Service | Used for | Where to set it |
| --- | --- | --- |
| Supabase project | Sign in, user roles, pending and approved results, party lists | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` in `.env`; `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` in `ui/.env` |
| Pinata account | Putting result sheet files on IPFS | `PINATA_JWT` in `.env` |
| MetaMask with Sepolia test ETH | Sending the final record to the contract | in the browser |
| Sepolia RPC URL (Alchemy, Infura or similar) | Reading records | `SEPOLIA_RPC_URL`, `VITE_SEPOLIA_RPC_URL` |
| Etherscan API key (optional) | Listing past transactions | `ETHERSCAN_API_KEY`, `VITE_ETHERSCAN_API_KEY` |

Start the pin server with `npm run pin:serve` (port 3001) and set `VITE_PIN_SERVER_URL=http://localhost:3001/api`. `docs/REBUILD.md` lists the Supabase tables and settings.

Never commit `.env` files. Only the `.env.example` templates belong in git.

## Honest status and limits

This is a prototype built to learn. Before anyone relied on it, these would need fixing:

- **The "signatures" are approvals in a database, not cryptographic signatures.** When a polling agent approves, the server adds their email to a list in Supabase. Agents do not sign with their own keys, and the contract does not check approvals.
- **Anyone can write to the contract.** `storeRecord` accepts a record from any address. A record on chain shows who sent it and when, not that agents agreed to it.
- **Users choose their own role.** The role, booth and "approved" flag are kept in Supabase user metadata, which a user sets at sign up. The server checks the role but not the admin approval before letting someone submit or approve a result.
- **The upload routes have no sign-in check.** Anyone who knows the server address can upload files through its Pinata account.
- **Names and emails go on chain in plain text.** The stored result includes the presiding officer's name and email, on a public chain where it can never be removed.
- **Test network only.** It has only been used on Ethereum Sepolia. The web app expects Sepolia (chain 11155111) in MetaMask, so on a local chain the wallet steps need a code change.
- **Places are partly real, results are not.** Division and district names and seat counts follow Bangladesh's parliamentary seats. Constituency names (such as "Dhaka-1") and booths ("Booth-1" to "Booth-40") are generated, not the official lists. The repository holds no real voter data or election results.
- **Tests are thin.** Two contract tests and ten unit tests. The browser (Playwright) test is a placeholder. ESLint reports 49 errors in the web app, mostly loose `any` types.
- The role label in the code is spelled "Pooling agents"; it means polling agents.

### Fixed for this release

- The pin server's sign-in checks used to keep running a request after refusing it. A request with no token got a 401 reply, but the route still ran with the server's full Supabase key and then crashed the server. For admin routes, that meant an approve or delete could still run. The checks now stop the request; `__tests__/pin-server-auth.test.ts` covers this.
- `hardhat.config.ts` now defaults to the local Hardhat network instead of Sepolia, so a plain `npx hardhat test` never reaches a public network.

## History of this repository

- **The original repository** was started on 14 February 2026 as a private repository. It holds 37 commits up to 6 March 2026, on four branches (`main`, `mobile_app`, `new_features` and `updated_ui`), and nine merged pull requests.
- **The pin server** first lived in a separate repository (`ipfs_pin_server`). Its code is in `server/` here, with the sign in fix described above.
- **What changed on 10 December 2026.** The original was renamed and kept private, and this public repository was made from a cleaned copy of its history. All 37 commits keep their original dates and messages. The cleaning changed the commit email addresses to GitHub's private address, replaced a personal email with `admin@example.com` and the server address with a placeholder, and removed macOS `._` files and the generated `mobile/ios` folder. One new commit on top adds the sign in fix, the test, the licence, this README and the project page.
- **Not carried over:** the old pull request pages. Their changes are in the history.

## Licence

MIT, see [LICENSE](LICENSE). The libraries it uses (Hardhat, ethers, React, Vite, Express, Supabase JS, Expo and others) keep their own licences, which are all permissive (mostly MIT). The project page uses Noto Sans and Caveat under the SIL Open Font License; the licence files are in `docs/assets/fonts/`.
