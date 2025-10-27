"use client";

import { ethers } from "ethers";
import {
  RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { FhevmInstance } from "@/fhevm/fhevmTypes";
import { FhevmDecryptionSignature } from "@/fhevm/FhevmDecryptionSignature";
import { GenericStringStorage } from "@/fhevm/GenericStringStorage";

type ClearValueType = {
  handle: string;
  clear: string | bigint | boolean;
};

import TypeChallengeABIJson from "@/abi/TypeChallengeABI.json";
import TypeChallengeAddressesJson from "@/abi/TypeChallengeAddresses.json";

type ContractInfoType = {
  abi: any;
  address?: `0x${string}`;
  chainId?: number;
  chainName?: string;
};

function getContractByChainId(chainId: number | undefined): ContractInfoType {
  const abi: any = TypeChallengeABIJson.abi ?? TypeChallengeABIJson;
  if (!chainId) {
    return { abi };
  }
  const entry = (TypeChallengeAddressesJson as Record<string, any>)[
    String(chainId)
  ];
  if (!entry || !("address" in entry) || entry.address === ethers.ZeroAddress) {
    return { abi, chainId };
  }
  return {
    address: entry.address as `0x${string}`,
    chainId: entry.chainId ?? chainId,
    chainName: entry.chainName,
    abi,
  };
}

export const useTypeChallenge = (parameters: {
  instance: FhevmInstance | undefined;
  fhevmDecryptionSignatureStorage: GenericStringStorage;
  eip1193Provider: ethers.Eip1193Provider | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  sameChain: RefObject<(chainId: number | undefined) => boolean>;
  sameSigner: RefObject<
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

  const [myHandles, setMyHandles] = useState<{
    wpm?: string;
    accuracy?: string;
    score?: string;
  }>({});
  const [myClear, setMyClear] = useState<{
    wpm?: ClearValueType;
    accuracy?: ClearValueType;
    score?: ClearValueType;
  }>({});
  const [records, setRecords] = useState<any[]>([]);
  const [recordEncryptedScoreByPlayer, setRecordEncryptedScoreByPlayer] = useState<Record<string, string>>({});
  const [recordDecryptedScoreByPlayer, setRecordDecryptedScoreByPlayer] = useState<Record<string, string>>({});
  const [recordDecryptedScoreByRecord, setRecordDecryptedScoreByRecord] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  const contractRef = useRef<ContractInfoType | undefined>(undefined);
  const isBusyRef = useRef<boolean>(busy);

  const contractInfo = useMemo(() => {
    const c = getContractByChainId(chainId);
    contractRef.current = c;
    // Only set the not-deployed message when chainId is known AND no address is configured
    if (c.chainId !== undefined && (!c.address || c.address === ethers.ZeroAddress)) {
      setMessage((prev) => prev || `TypeChallenge deployment not found for chainId=${c.chainId}.`);
    }
    return c;
  }, [chainId]);

  const isDeployed = useMemo(() => {
    // When chainId is undefined, do not force a false state; keep it undefined
    if (contractInfo.chainId === undefined) return undefined;
    return Boolean(contractInfo.address) && contractInfo.address !== ethers.ZeroAddress;
  }, [contractInfo.address, contractInfo.chainId]);

  const fetchMyHandles = useCallback(() => {
    if (!ethersReadonlyProvider || !contractInfo.address) return;
    const c = new ethers.Contract(
      contractInfo.address,
      contractInfo.abi,
      ethersReadonlyProvider
    );
    Promise.all([c.getMyEncryptedStats()])
      .then(([tuple]) => {
        const [wpm, accuracy, score] = tuple as [string, string, string];
        setMyHandles({ wpm, accuracy, score });
      })
      .catch(() => setMessage("getMyEncryptedStats failed"));
  }, [ethersReadonlyProvider, contractInfo.address, contractInfo.abi]);

  useEffect(() => {
    fetchMyHandles();
  }, [fetchMyHandles]);

  const canDecrypt = useMemo(() => {
    return instance && ethersSigner && myHandles && !busy;
  }, [instance, ethersSigner, myHandles, busy]);

  const decryptAll = useCallback(async () => {
    if (!canDecrypt || !contractInfo.address || !instance || !ethersSigner) return;
    setBusy(true);
    try {
      const sig = await FhevmDecryptionSignature.loadOrSign(
        instance,
        [contractInfo.address as `0x${string}`],
        ethersSigner,
        fhevmDecryptionSignatureStorage
      );
      if (!sig) {
        setMessage("Unable to build FHEVM decryption signature");
        return;
      }
      const handles: { handle: string; contractAddress: `0x${string}` }[] = [];
      if (myHandles.wpm && myHandles.wpm !== ethers.ZeroHash)
        handles.push({ handle: myHandles.wpm, contractAddress: contractInfo.address });
      if (myHandles.accuracy && myHandles.accuracy !== ethers.ZeroHash)
        handles.push({ handle: myHandles.accuracy, contractAddress: contractInfo.address });
      if (myHandles.score && myHandles.score !== ethers.ZeroHash)
        handles.push({ handle: myHandles.score, contractAddress: contractInfo.address });

      if (handles.length === 0) return;
      const res = await (instance as any).userDecrypt(
        handles,
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        sig.contractAddresses,
        sig.userAddress,
        sig.startTimestamp,
        sig.durationDays
      );
      const next: any = {};
      for (const h of handles) {
        next[h.handle] = res[h.handle];
      }
      setMyClear({
        wpm: myHandles.wpm ? { handle: myHandles.wpm, clear: next[myHandles.wpm] } : undefined,
        accuracy: myHandles.accuracy ? { handle: myHandles.accuracy, clear: next[myHandles.accuracy] } : undefined,
        score: myHandles.score ? { handle: myHandles.score, clear: next[myHandles.score] } : undefined,
      });
    } finally {
      setBusy(false);
    }
  }, [canDecrypt, contractInfo.address, instance, ethersSigner, myHandles, fhevmDecryptionSignatureStorage]);

  const canSubmit = useMemo(() => {
    return instance && ethersSigner && !busy && Boolean(contractInfo.address);
  }, [instance, ethersSigner, busy, contractInfo.address]);

  const submitResult = useCallback(
    async (args: {
      wpm: number;
      accuracy: number; // 0..100
      score: number;
      difficulty: number; // 0,1,2
      scoreClear: number;
      title: string;
    }) => {
      if (!canSubmit || !instance || !ethersSigner || !contractInfo.address) return;

      const c = new ethers.Contract(
        contractInfo.address,
        contractInfo.abi,
        ethersSigner
      );

      setBusy(true);
      try {
        // Encrypt inputs following the template pattern
        const input = (instance as any).createEncryptedInput(
          contractInfo.address,
          ethersSigner.address
        );
        input.add32(args.wpm);
        input.add32(args.accuracy);
        input.add32(args.score);
        const enc = await input.encrypt();

        const tx: ethers.TransactionResponse = await c.submitResult(
          enc.handles[0],
          enc.handles[1],
          enc.handles[2],
          enc.inputProof,
          args.difficulty,
          args.scoreClear,
          args.title
        );
        await tx.wait();
        setMessage(`submitResult done: ${tx.hash}`);
        fetchMyHandles();
        fetchRecords(0, 20);
      } catch (e: any) {
        setMessage(`submit failed: ${e?.message ?? e}`);
      } finally {
        setBusy(false);
      }
    },
    [canSubmit, instance, ethersSigner, contractInfo.address, contractInfo.abi, fetchMyHandles]
  );

  const fetchRecords = useCallback(
    async (offset: number, limit: number) => {
      if (!ethersReadonlyProvider || !contractInfo.address) return;
      const c = new ethers.Contract(
        contractInfo.address,
        contractInfo.abi,
        ethersReadonlyProvider
      );
      try {
        const page = await c.getRecords(offset, limit);
        setRecords(page as any[]);

        // Prefetch encrypted score handle for each player
        const uniquePlayers = Array.from(new Set((page as any[]).map((r: any) => r.player)));
        const nextMap: Record<string, string> = {};
        await Promise.all(
          uniquePlayers.map(async (player: string) => {
            try {
              const tuple = await c.getEncryptedStats(player);
              // tuple: [wpm, accuracy, score] as bytes32 strings
              const scoreHandle = (tuple?.[2] ?? "0x") as string;
              if (scoreHandle && scoreHandle !== ethers.ZeroHash) {
                nextMap[player.toLowerCase()] = scoreHandle;
              }
            } catch {
              // ignore
            }
          })
        );
        setRecordEncryptedScoreByPlayer((prev) => ({ ...prev, ...nextMap }));
      } catch {
        setMessage("getRecords failed");
      }
    },
    [ethersReadonlyProvider, contractInfo.address, contractInfo.abi]
  );

  const decryptRecordScoreFor = useCallback(
    async (player: string) => {
      if (!instance || !ethersSigner || !contractInfo.address) return;
      const signerAddr = (ethersSigner as any).address as string | undefined;
      if (!signerAddr || signerAddr.toLowerCase() !== player.toLowerCase()) {
        setMessage("You can only decrypt your own score");
        return;
      }
      const handle = recordEncryptedScoreByPlayer[player.toLowerCase()];
      if (!handle || handle === ethers.ZeroHash) return;

      setBusy(true);
      try {
        const sig = await FhevmDecryptionSignature.loadOrSign(
          instance,
          [contractInfo.address as `0x${string}`],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );
        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return;
        }
        const result = await (instance as any).userDecrypt(
          [{ handle, contractAddress: contractInfo.address }],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );
        const clear = result[handle];
        setRecordDecryptedScoreByPlayer((prev) => ({ ...prev, [player.toLowerCase()]: String(clear) }));
      } finally {
        setBusy(false);
      }
    },
    [instance, ethersSigner, contractInfo.address, recordEncryptedScoreByPlayer, fhevmDecryptionSignatureStorage]
  );

  const decryptRecordScoreForRecord = useCallback(
    async (
      player: string,
      timestamp: number,
      scoreClear: number,
      difficulty: number
    ) => {
      if (!instance || !ethersSigner || !contractInfo.address) return;
      const signerAddr = (ethersSigner as any).address as string | undefined;
      if (!signerAddr || signerAddr.toLowerCase() !== player.toLowerCase()) {
        setMessage("You can only decrypt your own score");
        return;
      }
      const handle = recordEncryptedScoreByPlayer[player.toLowerCase()];
      if (!handle || handle === ethers.ZeroHash) return;

      setBusy(true);
      try {
        const sig = await FhevmDecryptionSignature.loadOrSign(
          instance,
          [contractInfo.address as `0x${string}`],
          ethersSigner,
          fhevmDecryptionSignatureStorage
        );
        if (!sig) {
          setMessage("Unable to build FHEVM decryption signature");
          return;
        }
        const result = await (instance as any).userDecrypt(
          [{ handle, contractAddress: contractInfo.address }],
          sig.privateKey,
          sig.publicKey,
          sig.signature,
          sig.contractAddresses,
          sig.userAddress,
          sig.startTimestamp,
          sig.durationDays
        );
        const clear = String(result[handle]);
        const key = `${player.toLowerCase()}#${Number(timestamp)}#${Number(
          scoreClear
        )}#${Number(difficulty)}`;
        setRecordDecryptedScoreByRecord((prev) => ({ ...prev, [key]: clear }));
      } finally {
        setBusy(false);
      }
    },
    [
      instance,
      ethersSigner,
      contractInfo.address,
      recordEncryptedScoreByPlayer,
      fhevmDecryptionSignatureStorage,
    ]
  );

  return {
    contractAddress: contractInfo.address,
    isDeployed,
    myHandles,
    myClear,
    canDecrypt,
    decryptAll,
    canSubmit,
    submitResult,
    records,
    recordEncryptedScoreByPlayer,
    recordDecryptedScoreByPlayer,
    recordDecryptedScoreByRecord,
    decryptRecordScoreFor,
    decryptRecordScoreForRecord,
    fetchRecords,
    message,
    busy,
  };
};


