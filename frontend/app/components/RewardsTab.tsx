"use client";

interface RewardsTabProps {
  canInteract: boolean;
  canDecryptReward: boolean;
  isDecrypting: boolean;
  isMutating: boolean;
  clearReward: string | bigint | boolean | undefined;
  perfInput: string;
  setPerfInput: (value: string) => void;
  submitPerformance: (value: number) => void;
  computeAllocations: () => void;
  decryptReward: () => void;
}

export default function RewardsTab({
  canInteract,
  canDecryptReward,
  isDecrypting,
  isMutating,
  clearReward,
  perfInput,
  setPerfInput,
  submitPerformance,
  computeAllocations,
  decryptReward,
}: RewardsTabProps) {
  return (
    <div className="tab-content">
      <section className="section">
        <h2>📊 Submit Performance</h2>
        <p className="section-description">
          Enter your performance metric as a non-negative integer. This value will be encrypted locally on your device before being submitted to the blockchain, ensuring complete privacy.
        </p>
        <div className="input-group">
          <input 
            type="number" 
            placeholder="Enter performance value (e.g., 100)" 
            value={perfInput} 
            onChange={(e) => setPerfInput(e.target.value)}
            min="0"
          />
          <button
            onClick={() => submitPerformance(Number(perfInput))}
            disabled={!canInteract || isMutating || !perfInput}
            className="primary"
          >
            {isMutating ? "Submitting..." : "Submit Encrypted Performance"}
          </button>
        </div>
      </section>

      <section className="section">
        <h2>⚙️ Compute Allocations</h2>
        <p className="section-description">
          This operation uses a predefined plaintext total performance value (initially set to 100). Click the button below to recompute and distribute rewards proportionally to all participants based on their encrypted performance metrics.
        </p>
        <button 
          onClick={() => computeAllocations()} 
          disabled={!canInteract || isMutating} 
          className="primary"
        >
          {isMutating ? "Computing..." : "Compute Reward Allocations"}
        </button>
      </section>

      <section className="section">
        <h2>🎁 Decrypt My Reward</h2>
        <p className="section-description">
          Decrypt your personal reward allocation using your authorized FHE keys. This operation happens locally on your device, ensuring that only you can view your reward amount.
        </p>
        <button 
          onClick={decryptReward} 
          disabled={!canDecryptReward || isDecrypting} 
          className="secondary"
        >
          {isDecrypting ? (
            <>
              <span className="loading-spinner"></span> Decrypting...
            </>
          ) : "Decrypt My Reward"}
        </button>
        {clearReward !== undefined && (
          <div className="result-display" style={{ marginTop: '1rem' }}>
            <span className="result-label">Your Reward:</span>
            <span className="result-value">{String(clearReward)}</span>
          </div>
        )}
      </section>

      <section className="section">
        <h2>📈 Reward Information</h2>
        <p className="section-description">
          Your encrypted reward is calculated based on your performance contribution relative to the total performance pool. The reward allocation is computed using fully homomorphic encryption, ensuring that individual performance data remains private throughout the entire process.
        </p>
        <div className="info-card">
          <div className="info-card-header">
            <span className="info-card-icon">🔒</span>
            <span className="info-card-title">Privacy Guarantee</span>
          </div>
          <p className="info-card-text">
            Your performance data and reward amount are encrypted on-chain. Only you, with your authorized keys, can decrypt and view your personal reward allocation.
          </p>
        </div>
        <div className="info-card">
          <div className="info-card-header">
            <span className="info-card-icon">💡</span>
            <span className="info-card-title">How It Works</span>
          </div>
          <p className="info-card-text">
            The smart contract calculates your reward proportionally: <code>(Your Performance / Total Performance) × Reward Pool</code>. All computations happen on encrypted data using FHEVM technology.
          </p>
        </div>
      </section>
    </div>
  );
}
