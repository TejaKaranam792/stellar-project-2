#![cfg(test)]

use super::*;
use soroban_sdk::Env;

#[test]
fn test_vote() {
    let env = Env::default();
    let contract_id = env.register_contract(None, PollContract);
    let client = PollContractClient::new(&env, &contract_id);

    assert_eq!(client.get_votes(&1), 0);
    client.vote(&1);
    assert_eq!(client.get_votes(&1), 1);
    client.vote(&1);
    assert_eq!(client.get_votes(&1), 2);

    assert_eq!(client.get_votes(&2), 0);
    client.vote(&2);
    assert_eq!(client.get_votes(&2), 1);
}
