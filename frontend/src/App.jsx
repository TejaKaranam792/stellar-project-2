import { useState, useEffect } from 'react';
import {
    StellarWalletsKit,
    WalletNetwork,
    allowAllModules,
} from '@creit.tech/stellar-wallets-kit';
import { SorobanRpc, TransactionBuilder, xdr, Contract, Address, nativeToScVal, scValToNative } from '@stellar/stellar-sdk';
import './App.css';

const RPC_URL = 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';

// User needs to update this with their deployed contract ID
const CONTRACT_ID = 'CD______________________________________________________'; // Placeholder

function App() {
    const [kit, setKit] = useState(null);
    const [address, setAddress] = useState('');
    const [error, setError] = useState('');
    const [status, setStatus] = useState(''); 
    const [txHash, setTxHash] = useState('');
    const [votes, setVotes] = useState({ 1: 0, 2: 0 }); 
    const [loadingVotes, setLoadingVotes] = useState(false);

    useEffect(() => {
        const swk = new StellarWalletsKit({
            network: WalletNetwork.TESTNET,
            selectedWalletId: 'freighter',
            modules: allowAllModules(),
        });
        setKit(swk);
        // We can't fetch on init if the contract_id is empty, but user will fill it.
    }, []);

    const handleConnect = async () => {
        setError('');
        setStatus('');
        setTxHash('');
        try {
            await kit.openModal({
                onWalletSelected: async (option) => {
                    kit.setWallet(option.id);
                    try {
                        const publicKey = await kit.getPublicKey();
                        setAddress(publicKey);
                    } catch (e) {
                        handleError(e);
                    }
                },
            });
        } catch (e) {
            handleError(e);
        }
    };

    const handleError = (e) => {
        const msg = e?.message?.toLowerCase() || e?.toString().toLowerCase();
        
        if (msg.includes('not found') || msg.includes('not installed')) {
            setError('Wallet not found. Please install Freighter or your chosen wallet.');
        } else if (msg.includes('reject')) {
            setError('User rejected the request.');
        } else if (msg.includes('insufficient') || msg.includes('balance')) {
            setError('Insufficient balance to complete the transaction.');
        } else {
            setError('An error occurred: ' + (e?.message || 'Unknown error'));
        }
        setStatus('fail');
    };

    const handleVote = async (option) => {
        if (!address) {
            setError('Please connect your wallet first.');
            return;
        }
        if (CONTRACT_ID.includes('_')) {
            setError('Please deploy the contract and update the CONTRACT_ID in the code.');
            return;
        }
        
        setError('');
        setStatus('pending');
        setTxHash('');

        try {
            const server = new SorobanRpc.Server(RPC_URL);
            
            // 1. Get the account's details (Sequence number)
            const account = await server.getAccount(address);
            
            // 2. Build the transaction invoking the vote function
            const contract = new Contract(CONTRACT_ID);
            
            // Native option `u32` is converted to ScVal wrapper
            const optionScVal = nativeToScVal(option, { type: "u32" });
            
            const tx = new TransactionBuilder(account, {
                fee: "1000",
                networkPassphrase: NETWORK_PASSPHRASE,
            })
            .addOperation(contract.call("vote", optionScVal))
            .setTimeout(30)
            .build();
            
            // 3. Simulate the transaction to fetch footprint
            const simulatedTx = await server.simulateTransaction(tx);
            
            if (simulatedTx.error) {
                // Determine if it was an insufficient balance logic error, or other
                throw new Error(simulatedTx.error);
            }
            if (!simulatedTx.transactionData) {
                throw new Error("Simulation failed. Check contract logic & balances.");
            }
            
            // Assemble footprints
            tx.setTransactionData(simulatedTx.transactionData.build());
            tx.addResourceFee(simulatedTx.minResourceFee);

            // 4. Sign transaction via the user's wallet using the StellarWalletsKit
            const signedXdr = await kit.signTransaction(tx.toXDR(), { network: NETWORK_PASSPHRASE });
            
            // 5. Submit transaction to Soroban RPC
            const sendResponse = await server.sendTransaction(TransactionBuilder.fromXDR(signedXdr.signedTxXdr, NETWORK_PASSPHRASE));
            
            if (sendResponse.errorResultXdr) {
                throw new Error(sendResponse.errorResultXdr);
            }

            // 6. Wait for the transaction status
            setStatus('pending'); // Transferred to mempool, wait for inclusion
            setTxHash(sendResponse.hash);
            
            let statusRes;
            while(true) {
                statusRes = await server.getTransaction(sendResponse.hash);
                if (statusRes.status !== 'PENDING') {
                    break; 
                }
                await new Promise(resolve => setTimeout(resolve, 2000));
            }
            
            if (statusRes.status === 'SUCCESS') {
                setStatus('success');
                setVotes(v => ({...v, [option]: v[option] + 1})); // Optimistic update
            } else {
                setStatus('fail');
                setError('Transaction failed upon execution: ' + statusRes.status);
            }

        } catch (e) {
            handleError(e);
        }
    };

    return (
        <div className="container">
            <h1>Live Poll - Stellar dApp</h1>
            
            {!address ? (
                <button onClick={handleConnect} className="connect-btn">Connect Wallet</button>
            ) : (
                <div className="wallet-info">
                    <p>Connected: {address.slice(0, 5)}...{address.slice(-4)}</p>
                    <button onClick={() => setAddress('')} className="disconnect-btn">Disconnect</button>
                </div>
            )}

            {error && <div className="error-box">{error}</div>}
            
            {status && (
                <div className={`status-box ${status}`}>
                    <p>Transaction Status: {status.toUpperCase()}</p>
                    {txHash && (
                        <a href={`https://stellar.expert/explorer/testnet/tx/${txHash}`} target="_blank" rel="noreferrer">
                            View Transaction on Explorer
                        </a>
                    )}
                </div>
            )}

            <div className="poll-container">
                <div className="poll-option">
                    <h2>Option A (Cats)</h2>
                    <p>Votes casted (simulate): {votes[1]}</p>
                    <button className="vote-btn" onClick={() => handleVote(1)} disabled={status === 'pending'}>Vote Option A</button>
                </div>
                
                <div className="poll-option">
                    <h2>Option B (Dogs)</h2>
                    <p>Votes casted (simulate): {votes[2]}</p>
                    <button className="vote-btn" onClick={() => handleVote(2)} disabled={status === 'pending'}>Vote Option B</button>
                </div>
            </div>
            
            <div className="instructions">
                <h3>Developer Instructions to Deploy & Test:</h3>
                <p>1. Deploy the smart contract in <code>contracts/poll</code> to Testnet.</p>
                <p>2. Copy your contract ID and paste it in <code>App.jsx</code> (CONTRACT_ID variable).</p>
                <p>3. Vote from the frontend!</p>
            </div>
        </div>
    );
}

export default App;
