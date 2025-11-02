"use client";

import { ethers } from "ethers";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";
import { FairDistributionAddresses } from "@/abi/FairDistributionAddresses";
import { FairDistributionABI } from "@/abi/FairDistributionABI";

export type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

type ContractInfoType = {
  abi: typeof FairDistributionABI.abi;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getContractByChainId(
  chainId: number | undefined
): ContractInfoType {
  if (!chainId) {
    return { abi: FairDistributionABI.abi };
  }

  const entry =
    FairDistributionAddresses[chainId.toString() as keyof typeof FairDistributionAddresses];

  if (!("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi: FairDistributionABI.abi, chainId };
  }

  return {
    address: entry?.address as `0x${string}` | undefined,
    chainId: entry?.chainId ?? chainId,
    chainName: entry?.chainName,
    abi: FairDistributionABI.abi,
  };
}

export const useFairDistribution = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: React.RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: React.RefObject<
    (ethersSigner: ethers.JsonRpcSigner | undefined) => boolean
  >;
}) => {
  const {
    instance,
    fhevmDecryptionSignatureStorage,
    chainId,
    ethersSigner,
    ethersReadonlyProvider,
    sameChain,
    sameSigner,
  } = parameters;

  const [perfHandle, setPerfHandle] = useState<string | undefined>(undefined);
  const [rewardHandle, setRewardHandle] = useState<string | undefined>(undefined);
  const [totalHandle, setTotalHandle] = useState<string | undefined>(undefined);
  const [poolHandle, setPoolHandle] = useState<string | undefined>(undefined);

  const [clearReward, setClearReward] = useState<ClearValueType | undefined>(
    undefined
  );
  const clearRewardRef = useRef<ClearValueType | undefined>(undefined);

  const [message, setMessage] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isDecrypting, setIsDecrypting] = useState<boolean>(false);
  const [isMutating, setIsMutating] = useState<boolean>(false);

  const fdRef = useRef<ContractInfoType | undefined>(undefined);
  const isRefreshingRef = useRef<boolean>(isRefreshing);
  const isDecryptingRef = useRef<boolean>(isDecrypting);
  const isMutatingRef = useRef<boolean>(isMutating);

  const [ownerAddress, setOwnerAddress] = useState<string | undefined>(undefined);
  const [isOwner, setIsOwner] = useState<boolean>(false);

  const [clearTotal, setClearTotal] = useState<ClearValueType | undefined>(undefined);
  const clearTotalRef = useRef<ClearValueType | undefined>(undefined);
  const [clearPool, setClearPool] = useState<ClearValueType | undefined>(undefined);
  const clearPoolRef = useRef<ClearValueType | undefined>(undefined);

  const fd = useMemo(() => {
    const c = getContractByChainId(chainId);
    fdRef.current = c;
    if (!c.address) {
      setMessage(`FairDistribution deployment not found for chainId=${chainId}.`);
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    if (!fd) {
      return undefined;
    }
    return (Boolean(fd.address) && fd.address !== ethers.ZeroAddress);
  }, [fd]);

  const canGet = useMemo(() => {
    return Boolean(fd.address && ethersReadonlyProvider && !isRefreshing);
  }, [fd.address, ethersReadonlyProvider, isRefreshing]);

  const refreshHandles = useCallback(() => {
    if (isRefreshingRef.current) {
      return;
    }
    if (!fdRef.current?.address || !ethersReadonlyProvider) {
      setPerfHandle(undefined);
      setRewardHandle(undefined);
      setTotalHandle(undefined);
      setPoolHandle(undefined);
      return;
    }
    isRefreshingRef.current = true;
    setIsRefreshing(true);

    const thisChainId = fdRef.current.chainId;
    const contractAddress = fdRef.current.address;
    const contractRead = new ethers.Contract(
      contractAddress,
      fdRef.current.abi,
      ethersReadonlyProvider
    );
    const contractSender = ethersSigner
      ? new ethers.Contract(contractAddress, fdRef.current.abi, ethersSigner)
      : undefined;

    const perfPromise = contractSender
      ? contractSender.getMyPerformance()
      : Promise.resolve<string | undefined>(undefined);
    const rewardPromise = contractSender
      ? contractSender.getMyReward()
      : Promise.resolve<string | undefined>(undefined);
    const totalPromise = contractRead.getTotalPerformance();
    const poolPromise = contractRead.getRewardPool();
    const ownerPromise = contractRead.owner?.() ?? Promise.resolve<string | undefined>(undefined);

    Promise.all([perfPromise, rewardPromise, totalPromise, poolPromise, ownerPromise])
      .then(([ph, rh, th, po, ow]) => {
        if (sameChain.current(thisChainId) && contractAddress === fdRef.current?.address) {
          setPerfHandle(ph);
          setRewardHandle(rh);
          setTotalHandle(th);
          setPoolHandle(po);
          if (ow) {
            setOwnerAddress(ow as string);
            setIsOwner(Boolean(ethersSigner && (ethersSigner as any).address === ow));
          } else {
            setOwnerAddress(undefined);
            setIsOwner(false);
          }
        }
      })
      .finally(() => {
        isRefreshingRef.current = false;
        setIsRefreshing(false);
      });
  }, [ethersReadonlyProvider, ethersSigner, sameChain]);

  useEffect(() => {
    refreshHandles();
  }, [refreshHandles]);

  const canDecryptReward = useMemo(() => {
    return Boolean(
      fd.address &&
      instance &&
      ethersSigner &&
      !isRefreshing &&
      !isDecrypting &&
      rewardHandle &&
      rewardHandle !== ethers.ZeroHash &&
      rewardHandle !== clearReward?.handle
    );
  }, [fd.address, instance, ethersSigner, isRefreshing, isDecrypting, rewardHandle, clearReward]);

  const canDecryptTotal = useMemo(() => {
    return Boolean(
      fd.address &&
      instance &&
      ethersSigner &&
      isOwner &&
      !isRefreshing &&
      !isDecrypting &&
      totalHandle &&
      totalHandle !== ethers.ZeroHash &&
      totalHandle !== clearTotal?.handle
    );
  }, [fd.address, instance, ethersSigner, isOwner, isRefreshing, isDecrypting, totalHandle, clearTotal]);

  const canDecryptPool = useMemo(() => {
    return Boolean(
      fd.address &&
      instance &&
      ethersSigner &&
      isOwner &&
      !isRefreshing &&
      !isDecrypting &&
      poolHandle &&
      poolHandle !== ethers.ZeroHash &&
      poolHandle !== clearPool?.handle
    );
  }, [fd.address, instance, ethersSigner, isOwner, isRefreshing, isDecrypting, poolHandle, clearPool]);

  const decryptWithHandle = useCallback(async (
    label: string,
    targetHandle: string,
    setClear: (v: ClearValueType | undefined) => void,
    clearRef: React.MutableRefObject<ClearValueType | undefined>
  ) => {
    if (isRefreshingRef.current || isDecryptingRef.current) {
      return;
    }
    if (!fd.address || !instance || !ethersSigner) {
      return;
    }
    if (!targetHandle) {
      setClear(undefined);
      clearRef.current = undefined;
      return;
    }
    if (targetHandle === ethers.ZeroHash) {
      setClear({ handle: targetHandle, clear: BigInt(0) });
      clearRef.current = { handle: targetHandle, clear: BigInt(0) };
      return;
    }

    const thisChainId = chainId;
    const contractAddress = fd.address;
    const thisSigner = ethersSigner;

    isDecryptingRef.current = true;
    setIsDecrypting(true);
    setMessage(`Start decrypt ${label}`);

    const isStale = () =>
      contractAddress !== fdRef.current?.address ||
      !sameChain.current(thisChainId) ||
      !sameSigner.current(thisSigner);

    try {
      const sig: FhevmDecryptionSignature | null =
        await FhevmDecryptionSignature.loadOrSign(
          instance,
          [contractAddress as `0x${string}`],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );

      if (!sig) {
        setMessage("Unable to build FHEVM decryption signature");
        return;
      }

      if (isStale()) {
        setMessage("Ignore FHEVM decryption");
        return;
      }

      setMessage(`Call FHEVM userDecrypt for ${label}...`);

      const res = await instance.userDecrypt(
        [{ handle: targetHandle, contractAddress: contractAddress }],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );

      setMessage(`FHEVM userDecrypt for ${label} completed!`);

      if (isStale()) {
        setMessage("Ignore FHEVM decryption");
        return;
      }

      setClear({ handle: targetHandle, clear: res[targetHandle] });
      clearRef.current = { handle: targetHandle, clear: res[targetHandle] };
    } finally {
      isDecryptingRef.current = false;
      setIsDecrypting(false);
    }
  }, [chainId, fd.address, fhevmDecryptionSignatureStorage, instance, sameChain, sameSigner, ethersSigner]);

  const decryptReward = useCallback(() => {
    if (!rewardHandle) return;
    decryptWithHandle("reward", rewardHandle, setClearReward, clearRewardRef as any);
  }, [rewardHandle, decryptWithHandle]);

  const decryptTotal = useCallback(() => {
    if (!totalHandle) return;
    decryptWithHandle("total", totalHandle, setClearTotal, clearTotalRef as any);
  }, [totalHandle, decryptWithHandle]);

  const decryptPool = useCallback(() => {
    if (!poolHandle) return;
    decryptWithHandle("pool", poolHandle, setClearPool, clearPoolRef as any);
  }, [poolHandle, decryptWithHandle]);

  const canMutate = useMemo(() => {
    return Boolean(fd.address && instance && ethersSigner && !isRefreshing && !isMutating);
  }, [fd.address, instance, ethersSigner, isRefreshing, isMutating]);

  const submitPerformance = useCallback((value: number) => {
    if (isRefreshingRef.current || isMutatingRef.current) {
      return;
    }
    if (!fd.address || !instance || !ethersSigner || value < 0) {
      return;
    }
    const thisChainId = chainId;
    const contractAddress = fd.address;
    const thisSigner = ethersSigner;
    const contract = new ethers.Contract(contractAddress, fd.abi, thisSigner);

    isMutatingRef.current = true;
    setIsMutating(true);
    setMessage("Start submitPerformance...");

    const run = async () => {
      const isStale = () =>
        contractAddress !== fdRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisSigner);
      try {
        await new Promise((r) => setTimeout(r, 100));
        const input = instance.createEncryptedInput(
          contractAddress,
          thisSigner.address
        );
        input.add64(BigInt(Math.floor(value)));
        const enc = await input.encrypt();

        if (isStale()) {
          setMessage("Ignore submitPerformance");
          return;
        }

        setMessage("Call submitPerformance...");
        const tx: ethers.TransactionResponse = await contract.submitPerformance(
          enc.handles[0],
          enc.inputProof
        );
        const receipt = await tx.wait();
        setMessage(`submitPerformance completed status=${receipt?.status}`);
        if (!isStale()) refreshHandles();
      } catch {
        setMessage("submitPerformance Failed!");
      } finally {
        isMutatingRef.current = false;
        setIsMutating(false);
      }
    };

    run();
  }, [chainId, ethersSigner, fd.address, fd.abi, instance, refreshHandles, sameChain, sameSigner]);

  const setRewardPoolEnc = useCallback((value: number) => {
    if (isRefreshingRef.current || isMutatingRef.current) {
      return;
    }
    if (!fd.address || !instance || !ethersSigner || value < 0) {
      return;
    }
    const thisChainId = chainId;
    const contractAddress = fd.address;
    const thisSigner = ethersSigner;
    const contract = new ethers.Contract(contractAddress, fd.abi, thisSigner);

    isMutatingRef.current = true;
    setIsMutating(true);
    setMessage("Start setRewardPoolEnc...");

    const run = async () => {
      const isStale = () =>
        contractAddress !== fdRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisSigner);
      try {
        await new Promise((r) => setTimeout(r, 100));
        const input = instance.createEncryptedInput(
          contractAddress,
          thisSigner.address
        );
        input.add64(BigInt(Math.floor(value)));
        const enc = await input.encrypt();

        if (isStale()) {
          setMessage("Ignore setRewardPoolEnc");
          return;
        }

        setMessage("Call setRewardPoolEnc...");
        const tx: ethers.TransactionResponse = await contract.setRewardPoolEnc(
          enc.handles[0],
          enc.inputProof
        );
        const receipt = await tx.wait();
        setMessage(`setRewardPoolEnc completed status=${receipt?.status}`);
        if (!isStale()) refreshHandles();
      } catch {
        setMessage("setRewardPoolEnc Failed!");
      } finally {
        isMutatingRef.current = false;
        setIsMutating(false);
      }
    };

    run();
  }, [chainId, ethersSigner, fd.address, fd.abi, instance, refreshHandles, sameChain, sameSigner]);

  const setRewardPoolClear = useCallback((value: number) => {
    if (isRefreshingRef.current || isMutatingRef.current) {
      return;
    }
    if (!fd.address || !ethersSigner || value < 0) {
      return;
    }
    const thisChainId = chainId;
    const contractAddress = fd.address;
    const thisSigner = ethersSigner;
    const contract = new ethers.Contract(contractAddress, fd.abi, thisSigner);

    isMutatingRef.current = true;
    setIsMutating(true);
    setMessage("Start setRewardPoolClear...");

    const run = async () => {
      const isStale = () =>
        contractAddress !== fdRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisSigner);
      try {
        const tx: ethers.TransactionResponse = await contract.setRewardPoolClear(
          Math.floor(value)
        );
        const receipt = await tx.wait();
        setMessage(`setRewardPoolClear completed status=${receipt?.status}`);
        if (!isStale()) refreshHandles();
      } catch {
        setMessage("setRewardPoolClear Failed!");
      } finally {
        isMutatingRef.current = false;
        setIsMutating(false);
      }
    };

    run();
  }, [chainId, ethersSigner, fd.address, fd.abi, refreshHandles, sameChain, sameSigner]);

  const computeAllocations = useCallback(() => {
    if (isRefreshingRef.current || isMutatingRef.current) {
      return;
    }
    if (!fd.address || !ethersSigner) {
      return;
    }
    const thisChainId = chainId;
    const contractAddress = fd.address;
    const thisSigner = ethersSigner;
    const contract = new ethers.Contract(contractAddress, fd.abi, thisSigner);

    isMutatingRef.current = true;
    setIsMutating(true);
    setMessage("Start computeAllocations...");

    const run = async () => {
      const isStale = () =>
        contractAddress !== fdRef.current?.address ||
        !sameChain.current(thisChainId) ||
        !sameSigner.current(thisSigner);
      try {
        const tx: ethers.TransactionResponse = await contract.computeAllocations();
        const receipt = await tx.wait();
        setMessage(`computeAllocations completed status=${receipt?.status}`);
        if (!isStale()) refreshHandles();
      } catch {
        setMessage("computeAllocations Failed!");
      } finally {
        isMutatingRef.current = false;
        setIsMutating(false);
      }
    };

    run();
  }, [chainId, ethersSigner, fd.address, fd.abi, refreshHandles, sameChain, sameSigner]);

  return {
    contractAddress: fd.address,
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
    clearReward: clearReward?.clear,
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
    clearTotal: clearTotal?.clear,
    clearPool: clearPool?.clear,
  };
}


