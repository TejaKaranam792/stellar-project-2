import { useState, useEffect, useCallback } from 'react';
import {
    StellarWalletsKit,
    WalletNetwork,
    allowAllModules,
} from '@creit.tech/stellar-wallets-kit';
import {
    SorobanRpc,
    TransactionBuilder,
    Contract,
    nativeToScVal,
    BASE_FEE,
} from '@stellar/stellar-sdk';
import './App.css';

/* ============================================================
   CONFIGURATION — Update CONTRACT_ID after deploying
   ============================================================ */
const RPC_URL            = import.meta.env.VITE_SOROBAN_RPC_URL || 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = import.meta.env.VITE_NETWORK_PASSPHRASE || 'Test SDF Network ; September 2015';
const CONTRACT_ID        = import.meta.env.VITE_CONTRACT_ID || 'CD______________________________________________________';

const IS_CONTRACT_DEPLOYED = !CONTRACT_ID.includes('_');

const OPTIONS = [
    {
        id: 1,
        label: 'Option A',
        name: '🐱 Cats',
        description: 'Independent, mysterious, and endlessly graceful.',
        colorClass: 'option-a',
    },
    {
        id: 2,
        label: 'Option B',
        name: '🐶 Dogs',
        description: 'Loyal, playful, and always there for you.',
        colorClass: 'option-b',
    },
];

/* ============================================================
   HELPERS
   ============================================================ */
function shortenAddress(addr) {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function calcPct(val, total) {
    if (total === 0) return 0;
    return Math.round((val / total) * 100);
}

/* ============================================================
   MAIN COMPONENT
   ============================================================ */
function App() {
    const [kit,          setKit]          = useState(null);
    const [address,      setAddress]      = useState('');
    const [error,        setError]        = useState('');
    const [txStatus,     setTxStatus]     = useState(''); // '' | 'pending' | 'success' | 'fail'
    const [txHash,       setTxHash]       = useState('');
    const [votes,        setVotes]        = useState({ 1: 0, 2: 0 });
    const [loadingVotes, setLoadingVotes] = useState(false);

    /* ---- Init wallet kit ---- */
    useEffect(() => {
        const swk = new StellarWalletsKit({
            network: WalletNetwork.TESTNET,
            selectedWalletId: 'freighter',
            modules: allowAllModules(),
        });
        setKit(swk);
    }, []);

    /* ---- Fetch live vote counts from chain ---- */
    const fetchVotes = useCallback(async () => {
        if (!IS_CONTRACT_DEPLOYED) return;
        setLoadingVotes(true);
        try {
            const server   = new SorobanRpc.Server(RPC_URL);
            const contract = new Contract(CONTRACT_ID);

            const fetchOption = async (optionId) => {
                const tx = new TransactionBuilder(
                    // Use a "dummy" source for simulation — any valid public key works
                    await server.getAccount('GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN').catch(() => ({
                        accountId: () => 'GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN',
                        sequenceNumber: () => '0',
                        incrementSequenceNumber: () => {},
                    })),
                    { fee: BASE_FEE, networkPassphrase: NETWORK_PASSPHRASE }
                )
                    .addOperation(contract.call('get_votes', nativeToScVal(optionId, { type: 'u32' })))
                    .setTimeout(30)
                    .build();

                const sim = await server.simulateTransaction(tx);
                if (sim.result?.retval) {
                    const val = Number(sim.result.retval.u32());
                    return val;
                }
                return 0;
            };

            const [v1, v2] = await Promise.all([fetchOption(1), fetchOption(2)]);
            setVotes({ 1: v1, 2: v2 });
        } catch {
            // Silently ignore — vote counts will stay at local state
        } finally {
            setLoadingVotes(false);
        }
    }, []);

    /* Fetch on mount if contract is deployed */
    useEffect(() => {
        if (IS_CONTRACT_DEPLOYED) fetchVotes();
    }, [fetchVotes]);

    /* ---- Connect wallet ---- */
    const handleConnect = async () => {
        clearStatus();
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

    /* ---- Disconnect ---- */
    const handleDisconnect = () => {
        setAddress('');
        clearStatus();
    };

    /* ---- Error classifier ---- */
    const handleError = (e) => {
        const msg = (e?.message || e?.toString() || '').toLowerCase();

        if (msg.includes('not found') || msg.includes('not installed') || msg.includes('undefined')) {
            setError('🔌 Wallet not found. Please install Freighter or another supported wallet.');
        } else if (msg.includes('reject') || msg.includes('denied') || msg.includes('cancel')) {
            setError('🚫 Request rejected. You cancelled the wallet prompt.');
        } else if (msg.includes('insufficient') || msg.includes('balance') || msg.includes('xlm')) {
            setError('💸 Insufficient XLM balance. Fund your testnet account at friendbot.stellar.org.');
        } else {
            setError(`⚠️ Error: ${e?.message || 'Unknown error occurred.'}`);
        }
        setTxStatus('fail');
    };

    const clearStatus = () => {
        setError('');
        setTxStatus('');
        setTxHash('');
    };

    /* ---- Cast vote ---- */
    const handleVote = async (optionId) => {
        if (!address) {
            setError('🔑 Connect your wallet first to vote.');
            return;
        }
        if (!IS_CONTRACT_DEPLOYED) {
            setError('📦 Contract not deployed. Update CONTRACT_ID in .env with the deployed contract address.');
            return;
        }

        clearStatus();
        setTxStatus('pending');

        try {
            const server  = new SorobanRpc.Server(RPC_URL);
            const account = await server.getAccount(address);
            const contract = new Contract(CONTRACT_ID);

            // 1. Build transaction
            const tx = new TransactionBuilder(account, {
                fee:              BASE_FEE,
                networkPassphrase: NETWORK_PASSPHRASE,
            })
                .addOperation(contract.call('vote', nativeToScVal(optionId, { type: 'u32' })))
                .setTimeout(30)
                .build();

            // 2. Simulate to get footprint + resource fee
            const simResult = await server.simulateTransaction(tx);

            if (SorobanRpc.Api.isSimulationError(simResult)) {
                throw new Error(simResult.error);
            }

            // 3. Assemble (inject footprint + resource fee automatically)
            const assembled = SorobanRpc.assembleTransaction(tx, simResult).build();

            // 4. Sign via wallet
            const { signedTxXdr } = await kit.signTransaction(assembled.toXDR(), {
                network: NETWORK_PASSPHRASE,
            });

            // 5. Submit
            const sendResponse = await server.sendTransaction(
                TransactionBuilder.fromXDR(signedTxXdr, NETWORK_PASSPHRASE)
            );

            if (sendResponse.status === 'ERROR') {
                throw new Error(sendResponse.errorResultXdr || 'Transaction submission failed.');
            }

            setTxHash(sendResponse.hash);

            // 6. Poll for confirmation
            let confirmation;
            for (let i = 0; i < 15; i++) {
                await new Promise((r) => setTimeout(r, 2000));
                confirmation = await server.getTransaction(sendResponse.hash);
                if (confirmation.status !== 'NOT_FOUND') break;
            }

            if (confirmation?.status === 'SUCCESS') {
                setTxStatus('success');
                // Optimistic update + re-fetch from chain
                setVotes((v) => ({ ...v, [optionId]: v[optionId] + 1 }));
                setTimeout(fetchVotes, 3000); // Re-fetch after a short delay
            } else {
                throw new Error(`Transaction status: ${confirmation?.status || 'UNKNOWN'}`);
            }
        } catch (e) {
            handleError(e);
        }
    };

    /* ---- Derived ---- */
    const totalVotes = votes[1] + votes[2];
    const isVoting   = txStatus === 'pending';

    /* ============================================================
       RENDER
       ============================================================ */
    return (
        <div className="app-wrapper">
            {/* ---- HEADER ---- */}
            <div className="app-header">
                <div className="app-logo">
                    <div className="logo-badge">⭐</div>
                    <span className="logo-text">StellarPoll</span>
                </div>
                <h1>Live On-Chain Voting</h1>
                <p>Cast your vote on a Soroban smart contract, verifiable on the Stellar blockchain.</p>
                <div className="testnet-badge">Stellar Testnet</div>
            </div>

            {/* ---- MAIN CARD ---- */}
            <div className="card">
                {/* Wallet bar */}
                <div className="wallet-section">
                    <div className="wallet-status">
                        <div className={`wallet-dot ${address ? 'connected' : ''}`} />
                        <span className="wallet-label">
                            {address ? 'Wallet Connected' : 'No wallet connected'}
                        </span>
                        {address && (
                            <span className="wallet-address">{shortenAddress(address)}</span>
                        )}
                    </div>
                    {!address ? (
                        <button id="btn-connect" className="btn-connect" onClick={handleConnect}>
                            Connect Wallet
                        </button>
                    ) : (
                        <button id="btn-disconnect" className="btn-disconnect" onClick={handleDisconnect}>
                            Disconnect
                        </button>
                    )}
                </div>

                {/* Alerts */}
                <div className="card-body" style={{ paddingTop: 24 }}>
                    {error && (
                        <div className="alert alert-error" role="alert">
                            <span className="alert-icon">⚠</span>
                            <span>{error}</span>
                        </div>
                    )}

                    {txStatus === 'pending' && (
                        <div className="alert alert-pending" role="status">
                            <span className="spinner" />
                            <span>Transaction pending — waiting for on-chain confirmation…</span>
                        </div>
                    )}

                    {txStatus === 'success' && (
                        <div className="alert alert-success" role="status">
                            <span className="alert-icon">✓</span>
                            <div>
                                <div>Vote recorded on-chain successfully!</div>
                                {txHash && (
                                    <a
                                        href={`https://stellar.expert/explorer/testnet/tx/${txHash}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        View on Stellar Explorer ↗
                                    </a>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Poll */}
                    <div className="poll-header">
                        <div>
                            <h2 className="poll-title">🗳 Which do you prefer?</h2>
                            <p className="poll-subtitle">
                                {IS_CONTRACT_DEPLOYED
                                    ? `${totalVotes} vote${totalVotes !== 1 ? 's' : ''} recorded on-chain`
                                    : 'Deploy the contract to enable voting'}
                            </p>
                        </div>
                        <button
                            id="btn-refresh"
                            className="btn-refresh"
                            onClick={fetchVotes}
                            disabled={loadingVotes || !IS_CONTRACT_DEPLOYED}
                            title="Refresh vote counts"
                        >
                            {loadingVotes ? <span className="spinner" style={{ width: 12, height: 12 }} /> : '↻'}
                            Refresh
                        </button>
                    </div>

                    <div className="poll-grid">
                        {OPTIONS.map((opt) => {
                            const pct = calcPct(votes[opt.id], totalVotes);
                            return (
                                <div key={opt.id} className={`poll-option ${opt.colorClass}`}>
                                    <div className="option-emoji">{opt.name.split(' ')[0]}</div>
                                    <h3 className="option-label">{opt.name.slice(2)}</h3>
                                    <p className="option-description">{opt.description}</p>

                                    <div className="vote-stats">
                                        <span className="vote-count">{votes[opt.id]}</span>
                                        <span className="vote-pct">{pct}%</span>
                                    </div>
                                    <div className="progress-track">
                                        <div
                                            className={`progress-bar ${opt.colorClass}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>

                                    <button
                                        id={`btn-vote-${opt.id}`}
                                        className={`btn-vote ${opt.colorClass}`}
                                        onClick={() => handleVote(opt.id)}
                                        disabled={isVoting || !IS_CONTRACT_DEPLOYED}
                                    >
                                        {isVoting ? (
                                            <><span className="spinner" />Voting…</>
                                        ) : (
                                            `Vote ${opt.label}`
                                        )}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {/* Contract info */}
                    <div className="contract-info" style={{ marginTop: 28 }}>
                        <span className="contract-info-label">Contract</span>
                        <span className={`contract-info-value ${IS_CONTRACT_DEPLOYED ? '' : 'placeholder'}`}>
                            {IS_CONTRACT_DEPLOYED ? CONTRACT_ID : 'Not deployed — see setup instructions'}
                        </span>
                    </div>

                    {/* Dev note — only show if contract not deployed */}
                    {!IS_CONTRACT_DEPLOYED && (
                        <div className="dev-note">
                            <h4>⚙ Developer Setup</h4>
                            <ol>
                                <li>
                                    Build & deploy the contract in <code>contracts/poll</code> to Testnet using Stellar CLI.
                                </li>
                                <li>
                                    Copy the resulting contract address and set it as <code>VITE_CONTRACT_ID</code> in{' '}
                                    <code>frontend/.env</code>.
                                </li>
                                <li>Restart the dev server — voting will be live!</li>
                            </ol>
                        </div>
                    )}
                </div>
            </div>

            {/* FOOTER */}
            <div className="app-footer">
                Built on{' '}
                <a href="https://stellar.org" target="_blank" rel="noreferrer">Stellar</a>
                {' '}with Soroban smart contracts ·{' '}
                <a href="https://stellar.expert/explorer/testnet" target="_blank" rel="noreferrer">
                    Testnet Explorer
                </a>
            </div>
        </div>
    );
}

export default App;
