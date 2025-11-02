"use client";

interface PerformanceTabProps {
  canGet: boolean;
  isRefreshing: boolean;
  perfHandle: string | null;
  rewardHandle: string | null;
  totalHandle: string | null;
  poolHandle: string | null;
  refreshHandles: () => void;
}

export default function PerformanceTab({
  canGet,
  isRefreshing,
  perfHandle,
  rewardHandle,
  totalHandle,
  poolHandle,
  refreshHandles,
}: PerformanceTabProps) {
  return (
    <div className="tab-content">
      <section className="section">
        <h2>🔐 Encrypted Handles</h2>
        <p className="section-description">
          These are the encrypted handles stored on the blockchain. Each handle represents encrypted data that can only be decrypted by authorized parties.
        </p>
        <div className="handle-grid">
          <div className="handle-item">
            <div className="handle-label">My Performance Handle</div>
            <div className="handle-value">{perfHandle || "No data available"}</div>
          </div>
          <div className="handle-item">
            <div className="handle-label">My Reward Handle</div>
            <div className="handle-value">{rewardHandle || "No data available"}</div>
          </div>
          <div className="handle-item">
            <div className="handle-label">Total Performance Handle</div>
            <div className="handle-value">{totalHandle || "No data available"}</div>
          </div>
          <div className="handle-item">
            <div className="handle-label">Reward Pool Handle</div>
            <div className="handle-value">{poolHandle || "No data available"}</div>
          </div>
        </div>
        <button 
          onClick={refreshHandles} 
          disabled={!canGet || isRefreshing} 
          className="outline"
        >
          {isRefreshing ? "Refreshing..." : "Refresh Handles"}
        </button>
      </section>

      <section className="section">
        <h2>📋 About Encrypted Handles</h2>
        <p className="section-description">
          Encrypted handles are references to encrypted data stored on the blockchain. They allow you to interact with private data without revealing its contents.
        </p>
        <div className="info-card">
          <div className="info-card-header">
            <span className="info-card-icon">🔐</span>
            <span className="info-card-title">What are Handles?</span>
          </div>
          <p className="info-card-text">
            A handle is a unique identifier that points to encrypted data on the blockchain. Think of it as a secure reference that allows you to access your encrypted information without exposing the actual values to anyone else.
          </p>
        </div>
        <div className="info-card">
          <div className="info-card-header">
            <span className="info-card-icon">🛡️</span>
            <span className="info-card-title">Security Features</span>
          </div>
          <p className="info-card-text">
            All handles are protected by FHEVM (Fully Homomorphic Encryption Virtual Machine) technology. This ensures that computations can be performed on encrypted data without ever decrypting it, maintaining complete privacy throughout the process.
          </p>
        </div>
        <div className="info-card">
          <div className="info-card-header">
            <span className="info-card-icon">🔄</span>
            <span className="info-card-title">Handle Types</span>
          </div>
          <p className="info-card-text">
            <strong>Performance Handle:</strong> Your encrypted performance metric.<br/>
            <strong>Reward Handle:</strong> Your encrypted reward allocation.<br/>
            <strong>Total Performance Handle:</strong> Sum of all participants' performance.<br/>
            <strong>Reward Pool Handle:</strong> The total reward pool available for distribution.
          </p>
        </div>
      </section>
    </div>
  );
}
