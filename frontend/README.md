# StellarPoll — Frontend

React + Vite frontend for the **StellarPoll** decentralized voting dApp on Stellar Testnet.

## Stack

- **React 19** + **Vite 8**
- **@creit.tech/stellar-wallets-kit** — multi-wallet connector
- **@stellar/stellar-sdk** — Soroban RPC + transaction building
- **vite-plugin-node-polyfills** — Node.js Buffer polyfill for browser

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
VITE_SOROBAN_RPC_URL=https://soroban-testnet.stellar.org
VITE_NETWORK_PASSPHRASE="Test SDF Network ; September 2015"
VITE_CONTRACT_ID=C...YOUR_DEPLOYED_CONTRACT_ID...
```

## Commands

```bash
npm install       # Install dependencies
npm run dev       # Start local dev server (http://localhost:5173)
npm run build     # Build production bundle → dist/
npm run preview   # Preview production build locally
npm run lint      # Run oxlint
```

## Deploying to Vercel

```bash
npm install -g vercel
vercel --prod
```

Set the three environment variables above in your Vercel project dashboard.
