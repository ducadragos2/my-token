import { Keypair } from "@solana/web3.js";
import * as fs from "fs";
import * as dotenv from "dotenv";
dotenv.config();

export function loadWallet(pathOverride?: string): Keypair {
  const walletPath = pathOverride || process.env.WALLET_KEYPAIR_PATH;
  if (!walletPath) throw new Error("WALLET_KEYPAIR_PATH not set in .env");
  const raw = JSON.parse(fs.readFileSync(walletPath, "utf-8"));
  return Keypair.fromSecretKey(new Uint8Array(raw));
}
