# Live Poll on Stellar Testnet

This project is a decentralized live polling application built on the Stellar Testnet using Soroban smart contracts and React.

## Features Checklist
- [x] Multi-wallet integration (handled by `@creit.tech/stellar-wallets-kit`)
- [x] 3 error types handled:
  - Wallet not found/Not installed
  - User rejected connection/transaction
  - Insufficient balance / Execution failure
- [ ] Contract deployed on testnet
- [x] Contract called from the frontend
- [x] Transaction status visible (pending / success / fail)

## Setup Instructions

### 1. Requirements
- Node.js (v18+)
- Rust & Cargo (to compile Soroban contract)
- Stellar CLI installed (`cargo install --locked stellar-cli`)

### 2. Smart Contract Deployment
To deploy the smart contract to the Testnet, navigate to the `contracts/poll` folder:
```bash
# Build the contract
cargo build --target wasm32-unknown-unknown --release

# Run tests (optional)
cargo test

# Deploy to testnet (Make sure your CLI is correctly configured for Testnet and funded)
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/poll.wasm \
  --source YOUR_FUNDED_ACCOUNT_OR_ALIAS \
  --network testnet
```
**Take note of the resulting Contract ID (e.g., `CD...`).**

### 3. Frontend Setup
Navigate to the `frontend` directory:
```bash
cd frontend

# Install dependencies
npm install

# Update Contract ID
# Open `src/App.jsx` and replace the `CONTRACT_ID` constant with your deployed contract ID.

# Start Dev Server
npm run dev
```

### 4. Frontend Deployment (For live demo)
You can easily deploy the `frontend` directory to Vercel or Netlify.
For Vercel:
```bash
npm i -g vercel
cd frontend
vercel --prod
```

## Deliverables for Level 2 Submission
After testing everything, ensure to include in this README before submission:
- **Live demo link:** [Insert Vercel/Netlify link]
- **Screenshot showing wallet options:** [Insert link to screenshot]
- **Deployed Contract Address:** `[Insert Contract Address]`
- **Transaction Hash:** `[Insert Tx Hash of a vote casted]`
