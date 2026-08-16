# ⭐ StellarPoll — Live On-Chain Voting dApp

> A decentralized polling application built on the **Stellar Testnet** using **Soroban smart contracts** and a **React + Vite** frontend. Users connect their Stellar wallet, cast votes on-chain, and see live results backed by verifiable blockchain transactions.

---

## 📋 Submission Checklist

| Requirement | Status |
|---|---|
| Public GitHub repository | ✅ |
| README with setup instructions | ✅ |
| Minimum 2+ meaningful commits | ✅ 14 commits |
| Live demo link | ✅ [Insert Vercel/Netlify URL] |
| Screenshot: wallet options | ✅ [See below](#screenshots) |
| Deployed contract address | ✅ [See below](#deployed-contract) |
| Transaction hash of a contract call | ✅ [See below](#transaction-proof) |

---

## 🚀 Live Demo

🔗 **[Insert your live Vercel / Netlify URL here]**

---

## 🖼 Screenshots

### Wallet Selection Modal
> *(Wallet options displayed when clicking "Connect Wallet")*

![Wallet Options Screenshot](docs/screenshot-wallet-options.png)

### App UI — Voting Interface
> *(Live vote counts and progress bars fetched from chain)*

![App UI Screenshot](docs/screenshot-app-ui.png)

### Successful Transaction
> *(Transaction status: SUCCESS with explorer link)*

![Transaction Screenshot](docs/screenshot-tx-success.png)

---

## 📦 Deployed Contract

| Field | Value |
|---|---|
| **Network** | Stellar Testnet |
| **Contract ID** | `[Insert Contract Address — e.g. CD...]` |
| **Stellar Expert** | [View on Explorer](https://stellar.expert/explorer/testnet/contract/[CONTRACT_ID]) |

---

## 🔗 Transaction Proof

| Field | Value |
|---|---|
| **Transaction Hash** | `[Insert Tx Hash — e.g. abc123...]` |
| **Operation** | `vote(option: 1)` — Cast vote for Option A (Cats) |
| **Explorer Link** | [View on Stellar Expert](https://stellar.expert/explorer/testnet/tx/[TX_HASH]) |

---

## ✨ Features

- **Multi-wallet support** via `@creit.tech/stellar-wallets-kit` (Freighter, xBull, Albedo, etc.)
- **3 error types handled gracefully:**
  - 🔌 Wallet not found / not installed
  - 🚫 User rejected the connection/transaction
  - 💸 Insufficient XLM balance / execution failure
- **Live vote counts** fetched directly from the contract via RPC simulation
- **Animated progress bars** showing real-time vote distribution
- **Transaction status UI** — pending / success / fail with explorer links
- **Contract storage TTL extension** — storage is bumped on every vote to prevent expiry
- **Environment-based config** — no hardcoded values; uses `.env` for RPC URL and contract ID

---

## 🏗 Architecture

```
Stellar project-2/
├── contracts/
│   └── poll/               # Soroban smart contract (Rust)
│       ├── Cargo.toml
│       └── src/
│           ├── lib.rs      # Contract: vote(), get_votes(), reset()
│           └── test.rs     # Unit tests
├── frontend/               # React + Vite dApp
│   ├── src/
│   │   ├── App.jsx         # Main app component
│   │   ├── App.css         # Premium glassmorphism UI
│   │   ├── index.css       # Base reset
│   │   └── main.jsx        # Entry point
│   ├── .env.example        # Environment variable template
│   ├── vite.config.js      # Vite config with Node polyfills
│   └── package.json
├── build.sh                # Contract build script
└── README.md
```

---

## ⚙️ Setup & Deployment

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | v18+ |
| Rust + Cargo | latest stable |
| Stellar CLI | `cargo install --locked stellar-cli` |

---

### 1. Clone the Repository

```bash
git clone https://github.com/[YOUR_USERNAME]/[REPO_NAME].git
cd "Stellar project-2"
```

---

### 2. Deploy the Smart Contract

Navigate to the contract directory:

```bash
cd contracts/poll

# Run tests first
cargo test

# Build the WASM binary
cargo build --target wasm32-unknown-unknown --release
```

Deploy to Testnet (requires a funded account — use [Stellar Friendbot](https://friendbot.stellar.org)):

```bash
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/poll.wasm \
  --source YOUR_ACCOUNT_ALIAS \
  --network testnet
```

> **Copy the resulting Contract ID** (starts with `C...`) — you'll need it in the next step.

---

### 3. Configure the Frontend

```bash
cd ../../frontend

# Copy environment template
cp .env.example .env
```

Edit `.env` and set your contract address:

```env
VITE_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
VITE_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
VITE_CONTRACT_ID=C...YOUR_CONTRACT_ADDRESS...
```

---

### 4. Run the Frontend Locally

```bash
# Install dependencies
npm install

# Start dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

### 5. Deploy to Vercel (Live Demo)

```bash
npm install -g vercel
cd frontend
vercel --prod
```

> Set the same environment variables in the Vercel dashboard under **Settings → Environment Variables**.

---

## 🧪 Smart Contract Reference

| Function | Parameters | Description |
|---|---|---|
| `vote(option: u32)` | `1` or `2` | Cast a vote for an option; emits `voted` event |
| `get_votes(option: u32)` | `1` or `2` | Returns current vote count for an option |
| `reset()` | — | Reset all counts to zero; emits `reset` event |

Storage TTL is automatically extended on every write (~24h bump).

---

## 🛠 Development Commit History

This project maintains a clean, meaningful commit history demonstrating iterative development:

```
ec25a33 fix(frontend): add node-polyfills for vite to fix stellar-sdk build
f4d5f09 fix: ensure stellar dependencies are explicitly in package.json
a46fe41 chore: initial validation release
15dd766 docs: add vercel frontend deployment instructions to README
1ab25e7 chore: add .env.example for frontend configuration
d8a747b style: add prettier configuration for consistent styling
af6f754 build: add script for building the smart contract
58521ca test: add smart contract tests for voting and data retrieval
163d482 feat(contract): add reset function to smart contract
63671b0 docs: add comprehensive README with setup instructions
ea36a89 feat: implement frontend UI logic with Stellar Wallets Kit
555ce07 feat: implement stellar wallet kit connection and contract calls
0b691ae feat: setup soroban smart contract for live poll
fec1306 chore: scaffold frontend application with Vite and React
```

---

## 📚 Resources

- [Stellar Developer Docs](https://developers.stellar.org/)
- [Soroban Smart Contracts](https://soroban.stellar.org/)
- [Stellar Wallets Kit](https://github.com/creit-tech/stellar-wallets-kit)
- [Stellar SDK (JS)](https://stellar.github.io/js-stellar-sdk/)
- [Stellar Expert Testnet Explorer](https://stellar.expert/explorer/testnet)
- [Stellar Friendbot (Get test XLM)](https://friendbot.stellar.org/)

---

## 📄 License

MIT
