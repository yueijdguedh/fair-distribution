"use client";

interface AdminTabProps {
  canInteract: boolean;
  isMutating: boolean;
  isOwner: boolean;
  canDecryptTotal: boolean;
  canDecryptPool: boolean;
  clearTotal: string | bigint | boolean | undefined;
  clearPool: string | bigint | boolean | undefined;
  poolEncInput: string;
  poolClearInput: string;
  setPoolEncInput: (value: string) => void;
  setPoolClearInput: (value: string) => void;
  setRewardPoolEnc: (value: number) => void;
  setRewardPoolClear: (value: number) => void;
  decryptTotal: () => void;
  decryptPool: () => void;
}

export default function AdminTab({
  canInteract,
  isMutating,
  isOwner,
  canDecryptTotal,
  canDecryptPool,
  clearTotal,
  clearPool,
  poolEncInput,
  poolClearInput,
  setPoolEncInput,
  setPoolClearInput,
  setRewardPoolEnc,
  setRewardPoolClear,
  decryptTotal,
  decryptPool,
}: AdminTabProps) {
  return (
    <div className="tab-content">
      <section className="section">
        <h2>💰 Set Reward Pool</h2>
        <p className="section-description">
          Only the contract owner can update the reward pool. You can set it as an encrypted value for maximum privacy, or as a plaintext value for transparency.
        </p>
        {!isOwner && (
          <div className="status-message" style={{ borderLeftColor: 'var(--orange-primary)', marginBottom: '1rem' }}>
            ⚠️ You are not the contract owner. Only the owner can modify the reward pool.
          </div>
        )}
        <div className="input-group">
          <input 
            type="number" 
            placeholder="Encrypted pool amount" 
            value={poolEncInput} 
            onChange={(e) => setPoolEncInput(e.target.value)}
            min="0"
          />
          <button 
            onClick={() => setRewardPoolEnc(Number(poolEncInput))} 
            disabled={!canInteract || isMutating || !poolEncInput || !isOwner} 
            className="primary"
          >
            Set Encrypted Pool
          </button>
        </div>
        <div className="input-group">
          <input 
            type="number" 
            placeholder="Plaintext pool amount" 
            value={poolClearInput} 
            onChange={(e) => setPoolClearInput(e.target.value)}
            min="0"
          />
          <button 
            onClick={() => setRewardPoolClear(Number(poolClearInput))} 
            disabled={!canInteract || isMutating || !poolClearInput || !isOwner} 
            className="secondary"
          >
            Set Plaintext Pool
          </button>
        </div>
      </section>

      <section className="section">
        <h2>🔓 Owner Decryption</h2>
        <p className="section-description">
          These decryption operations are restricted to the contract owner. The owner can decrypt global handles to view aggregate statistics while maintaining individual participant privacy.
        </p>
        {!isOwner && (
          <div className="status-message" style={{ borderLeftColor: 'var(--orange-primary)', marginBottom: '1rem' }}>
            ⚠️ You are not the contract owner. Only the owner can decrypt global handles.
          </div>
        )}
        <div className="button-group">
          <button 
            onClick={decryptTotal} 
            disabled={!isOwner || !canDecryptTotal} 
            className="outline"
          >
            Decrypt Total Performance
          </button>
          <button 
            onClick={decryptPool} 
            disabled={!isOwner || !canDecryptPool} 
            className="outline"
          >
            Decrypt Reward Pool
          </button>
        </div>
        {(clearTotal !== undefined || clearPool !== undefined) && (
          <div className="handle-grid" style={{ marginTop: '1.5rem' }}>
            {clearTotal !== undefined && (
              <div className="result-display">
                <span className="result-label">Total Performance:</span>
                <span className="result-value">{String(clearTotal)}</span>
              </div>
            )}
            {clearPool !== undefined && (
              <div className="result-display">
                <span className="result-label">Reward Pool:</span>
                <span className="result-value">{String(clearPool)}</span>
              </div>
            )}
          </div>
        )}
      </section>

      <section className="section">
        <h2>📋 Admin Notes</h2>
        <p className="section-description">
          As the contract owner, you have special privileges to manage the reward pool and view aggregate statistics.
        </p>
        <div className="info-card">
          <div className="info-card-header">
            <span className="info-card-icon">🛡️</span>
            <span className="info-card-title">Privacy Protection</span>
          </div>
          <p className="info-card-text">
            While you can view total performance and pool amounts, individual participant performance data remains encrypted and private. The system ensures fair distribution without revealing personal metrics.
          </p>
        </div>
      </section>
    </div>
  );
}

