"use client";
import { useConnection } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { getMint } from "@solana/spl-token";
import { useEffect, useState } from "react";

interface Stats {
  supply: number;
  decimals: number;
}

export function TokenStats() {
  const { connection } = useConnection();
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const mintAddress = process.env.NEXT_PUBLIC_MINT_ADDRESS;

  useEffect(() => {
    if (!mintAddress) {
      setError("NEXT_PUBLIC_MINT_ADDRESS not configured");
      return;
    }
    async function load() {
      try {
        const mint = await getMint(connection, new PublicKey(mintAddress!));
        setStats({
          supply: Number(mint.supply) / 10 ** mint.decimals,
          decimals: mint.decimals,
        });
      } catch (err) {
        setError("Failed to load token stats");
        console.error(err);
      }
    }
    load();
  }, [connection, mintAddress]);

  if (error) {
    return <p className="text-red-400 text-sm">{error}</p>;
  }
  if (!stats) {
    return <p className="text-gray-400 text-sm animate-pulse">Loading token stats...</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-4 p-4 bg-gray-800 rounded-xl border border-gray-700">
      <div>
        <p className="text-gray-400 text-sm uppercase tracking-wide">Total Supply</p>
        <p className="text-white font-bold text-xl mt-1">
          {stats.supply.toLocaleString()}
        </p>
      </div>
      <div>
        <p className="text-gray-400 text-sm uppercase tracking-wide">Decimals</p>
        <p className="text-white font-bold text-xl mt-1">{stats.decimals}</p>
      </div>
    </div>
  );
}
