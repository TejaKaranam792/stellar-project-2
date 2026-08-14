#![no_std]
use soroban_sdk::{contract, contractimpl, Env, Symbol, symbol_short, log};

#[contract]
pub struct PollContract;

#[contractimpl]
impl PollContract {
    /// Initialize with an optional reset if we wanted to
    pub fn reset(env: Env) {
        env.storage().instance().set(&1u32, &0u32);
        env.storage().instance().set(&2u32, &0u32);
        
        let topics = (symbol_short!("reset"),);
        env.events().publish(topics, ());
    }

    pub fn vote(env: Env, option: u32) {
        let mut votes: u32 = env.storage().instance().get(&option).unwrap_or(0);
        votes += 1;
        env.storage().instance().set(&option, &votes);
        
        let topics = (symbol_short!("voted"), option);
        env.events().publish(topics, votes);
        
        log!(&env, "Option {} received a vote! Total: {}", option, votes);
    }

    pub fn get_votes(env: Env, option: u32) -> u32 {
        env.storage().instance().get(&option).unwrap_or(0)
    }
}

mod test;
