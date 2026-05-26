import { Connection, clusterApiUrl } from "@solana/web3.js";
import * as dotenv from "dotenv";
dotenv.config();

export function getConnection(): Connection {
  const network = process.env.SOLANA_NETWORK || "devnet";
  const url =
    network === "mainnet-beta"
      ? process.env.RPC_URL!
      : clusterApiUrl("devnet");
  return new Connection(url, "confirmed");
}
