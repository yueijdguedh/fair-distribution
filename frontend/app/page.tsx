"use client";

import { useMemo, useState } from "react";
import { useMetaMaskEthersSigner } from "@/hooks/metamask/useMetaMaskEthersSigner";
import { useFhevm } from "@/fhevm/useFhevm";
import { useFairDistribution } from "@/hooks/useFairDistribution";
import { useInMemoryStorage } from "@/hooks/useInMemoryStorage";
import Sidebar from "./components/Sidebar";
import PerformanceTab from "./components/PerformanceTab";
import RewardsTab from "./components/RewardsTab";
import AdminTab from "./components/AdminTab";

export default function Page() {
  // Main page component for fair distribution dApp
  const [activeTab, setActiveTab] = useState<string>("performance");
  
  const {
    provider,
    chainId,
    isConnected,
    connect,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = useMetaMaskEthersSigner();

  const { instance, status } = useFhevm({ provider, chainId, enabled: isConnected, initialMockChains: { 31337: "http://localhost:8545" } });
  const { storage } = useInMemoryStorage();

  const [perfInput, setPerfInput] = useState<string>("");
  const [poolEncInput, setPoolEncInput] = useState<string>("");
  const [poolClearInput, setPoolClearInput] = useState<string>("");

  const {
    contractAddress,
    canGet,
    canDecryptReward,
    canMutate,
    decryptReward,
    submitPerformance,
    setRewardPoolEnc,
    setRewardPoolClear,
    computeAllocations,
    refreshHandles,
    message,
    perfHandle,
    rewardHandle,
    totalHandle,
    poolHandle,
    clearReward,
    isDecrypting,
    isRefreshing,
    isMutating,
    isDeployed,
    ownerAddress,
    isOwner,
    canDecryptTotal,
    canDecryptPool,
    decryptTotal,
    decryptPool,
    clearTotal,
    clearPool,
  } = useFairDistribution({
    instance,
    fhevmDecryptionSignatureStorage: storage,
    eip1193Provider: provider,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  });

  const canInteract = useMemo(() => isConnected && status === "ready" && Boolean(contractAddress), [isConnected, status, contractAddress]);

  const getStatusBadge = () => {
    if (!isConnected) return <span className="badge error">Disconnected</span>;
    if (status === "ready") return <span className="badge success">Ready</span>;
    if (status === "loading") return <span className="badge warning">Loading</span>;
    return <span className="badge info">{status}</span>;
  };

  const showNotDeployed = Boolean(chainId) && !isDeployed;
  const displayContractAddress = isDeployed ? contractAddress : "-";
  const derivedMessage = (() => {
    if (!message) return "";
    const lower = message.toLowerCase();
    if (lower.includes("not deployed") || lower.includes("not found")) {
      return showNotDeployed ? message : "";
    }
    return message;
  })();

  const renderTabContent = () => {
    switch (activeTab) {
      case "performance":
        return (
          <PerformanceTab
            canGet={canGet}
            isRefreshing={isRefreshing}
            perfHandle={perfHandle ?? null}
            rewardHandle={rewardHandle ?? null}
            totalHandle={totalHandle ?? null}
            poolHandle={poolHandle ?? null}
            refreshHandles={refreshHandles}
          />
        );
      case "rewards":
        return (
          <RewardsTab
            canInteract={canInteract}
            canDecryptReward={canDecryptReward}
            isDecrypting={isDecrypting}
            isMutating={isMutating}
            clearReward={clearReward}
            perfInput={perfInput}
            setPerfInput={setPerfInput}
            submitPerformance={submitPerformance}
            computeAllocations={computeAllocations}
            decryptReward={decryptReward}
          />
        );
      case "admin":
        return (
          <AdminTab
            canInteract={canInteract}
            isMutating={isMutating}
            isOwner={isOwner}
            canDecryptTotal={canDecryptTotal}
            canDecryptPool={canDecryptPool}
            clearTotal={clearTotal}
            clearPool={clearPool}
            poolEncInput={poolEncInput}
            poolClearInput={poolClearInput}
            setPoolEncInput={setPoolEncInput}
            setPoolClearInput={setPoolClearInput}
            setRewardPoolEnc={setRewardPoolEnc}
            setRewardPoolClear={setRewardPoolClear}
            decryptTotal={decryptTotal}
            decryptPool={decryptPool}
          />
        );
      default:
        return null;
    }
  };

  return (
    <main className="app-layout">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      
      <div className="main-content">
        <div className="container">
          <div className="header-info">
            <div className="info-grid">
              <div className="info-item">
                <span className="info-label">Chain ID</span>
                <span className="info-value">{chainId ?? "Not Connected"}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Connection Status</span>
                <span className="info-value">{getStatusBadge()}</span>
              </div>
              <div className="info-item">
                <span className="info-label">FHEVM Status</span>
                <span className="info-value highlight">{status.toUpperCase()}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Contract Address</span>
                <span className="info-value" style={{ fontSize: '0.85rem', wordBreak: 'break-all' }}>
                  {displayContractAddress}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Contract Owner</span>
                <span className="info-value" style={{ fontSize: '0.85rem', wordBreak: 'break-all' }}>
                  {ownerAddress ?? "Unknown"}
                </span>
              </div>
              {isOwner && (
                <div className="info-item">
                  <span className="info-label">Your Role</span>
                  <span className="info-value success">✓ Owner</span>
                </div>
              )}
            </div>
            {derivedMessage && <div className="status-message">{derivedMessage}</div>}
            {!derivedMessage && showNotDeployed && (
              <div className="status-message">No contract is configured for the current network.</div>
            )}
          </div>

          {!isConnected ? (
            <div className="connect-container">
              <button onClick={connect} className="primary">
                Connect MetaMask Wallet
              </button>
            </div>
          ) : (
            renderTabContent()
          )}
        </div>
      </div>
    </main>
  );
}
