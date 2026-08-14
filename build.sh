#!/bin/bash
echo "Building Soroban Smart Contract..."
cd contracts/poll
cargo test
cargo build --target wasm32-unknown-unknown --release

echo "Build complete. Wasm file is at: contracts/poll/target/wasm32-unknown-unknown/release/poll.wasm"
