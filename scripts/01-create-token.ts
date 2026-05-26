import {
  Keypair,
} from "@solana/web3.js";
import {
  createMint,
  getOrCreateAssociatedTokenAccount,
  mintTo,
  TOKEN_PROGRAM_ID,
} from "@solana/spl-token";
import * as fs from "fs";
import * as dotenv from "dotenv";
import { getConnection } from "./utils/connection";
import { loadWallet } from "./utils/wallet";

dotenv.config();

async function createToken() {
  const connection = getConnection();
  const wallet = loadWallet();

  console.log("Creator wallet:", wallet.publicKey.toBase58());

  const balance = await connection.getBalance(wallet.publicKey);
  console.log("Balance:", balance / 1e9, "SOL");
  if (balance < 0.05 * 1e9) throw new Error("Insufficient SOL — need at least 0.05 SOL");

  const decimals = parseInt(process.env.TOKEN_DECIMALS || "6");

  const mintKeypair = Keypair.generate();
  console.log("Mint address will be:", mintKeypair.publicKey.toBase58());

  const mint = await createMint(
    connection,
    wallet,
    wallet.publicKey,
    wallet.publicKey,
    decimals,
    mintKeypair,
    undefined,
    TOKEN_PROGRAM_ID
  );

  console.log("✓ Mint created:", mint.toBase58());

  fs.mkdirSync("./keypairs", { recursive: true });
  const mintKeypairPath = `./keypairs/mint-${mint.toBase58()}.json`;
  fs.writeFileSync(mintKeypairPath, JSON.stringify(Array.from(mintKeypair.secretKey)));
  console.log("✓ Mint keypair saved to:", mintKeypairPath, "(back this up securely!)");

  const creatorTokenAccount = await getOrCreateAssociatedTokenAccount(
    connection,
    wallet,
    mint,
    wallet.publicKey
  );
  console.log("✓ Creator token account:", creatorTokenAccount.address.toBase58());

  const supplyRaw = process.env.TOKEN_SUPPLY || "1000000000";
  if (!/^\d+$/.test(supplyRaw)) throw new Error(`TOKEN_SUPPLY must be a positive integer, got: "${supplyRaw}"`);
  const totalSupply = BigInt(supplyRaw) * BigInt(10 ** decimals);

  await mintTo(
    connection,
    wallet,
    mint,
    creatorTokenAccount.address,
    wallet.publicKey,
    totalSupply
  );

  console.log(`✓ Minted ${supplyRaw} ${process.env.TOKEN_SYMBOL || "tokens"} to creator wallet`);

  const network = process.env.SOLANA_NETWORK || "devnet";
  const config = {
    mintAddress: mint.toBase58(),
    creatorTokenAccount: creatorTokenAccount.address.toBase58(),
    network,
    decimals,
    totalSupply: supplyRaw,
    createdAt: new Date().toISOString(),
  };
  fs.writeFileSync("./token-config.json", JSON.stringify(config, null, 2));
  console.log("✓ Config saved to token-config.json");
  const clusterParam = network === "mainnet-beta" ? "" : `?cluster=${network}`;
  console.log("\nSolana Explorer:");
  console.log(`  https://explorer.solana.com/address/${mint.toBase58()}${clusterParam}`);
}

createToken().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
