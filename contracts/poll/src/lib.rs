#![no_std]
use soroban_sdk::{contract, contractimpl, Env, symbol_short, log};

const LEDGER_BUMP: u32 = 17280;   // ~24 hours at 5s per ledger

#[contract]
pub struct PollContract;

#[contractimpl]
impl PollContract {
    /// Reset all vote counts to zero. Extend storage TTL.
    pub fn reset(env: Env) {
        env.storage().instance().set(&1u32, &0u32);
        env.storage().instance().set(&2u32, &0u32);
        env.storage().instance().extend_ttl(LEDGER_BUMP, LEDGER_BUMP);

        let topics = (symbol_short!("reset"),);
        env.events().publish(topics, ());
    }

    /// Cast a vote for an option (1 or 2). Extends storage TTL on every call.
    pub fn vote(env: Env, option: u32) {
        let mut votes: u32 = env.storage().instance().get(&option).unwrap_or(0);
        votes += 1;
        env.storage().instance().set(&option, &votes);
        env.storage().instance().extend_ttl(LEDGER_BUMP, LEDGER_BUMP);

        let topics = (symbol_short!("voted"), option);
        env.events().publish(topics, votes);

        log!(&env, "Option {} received a vote! Total: {}", option, votes);
    }

    /// Return the current vote count for a given option.
    pub fn get_votes(env: Env, option: u32) -> u32 {
        env.storage().instance().get(&option).unwrap_or(0)
    }
}

mod test;
