import {
  Raydium,
  TxVersion,
  CREATE_CPMM_POOL_PROGRAM,
  CREATE_CPMM_POOL_FEE_ACC,
} from "@raydium-io/raydium-sdk-v2";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";
import BN from "bn.js";
import * as fs from "fs";
import * as dotenv from "dotenv";
import { getConnection } from "./utils/connection";
import { loadWallet } from "./utils/wallet";

dotenv.config();

const WSOL_MINT = "So11111111111111111111111111111111111111112";

async function createPool() {
  if (!fs.existsSync("./token-config.json")) {
    throw new Error("token-config.json not found. Run 01-create-token.ts first.");
  }
  const config = JSON.parse(fs.readFileSync("./token-config.json", "utf-8"));
  if (!config.mintAddress) {
    throw new Error("mintAddress missing from token-config.json. Run 01-create-token.ts first.");
  }
  if (config.poolAddress) {
    console.log("⚠️  Pool already created:", config.poolAddress);
    console.log("    Delete poolAddress from token-config.json to force recreation.");
    process.exit(0);
  }

  const network = process.env.SOLANA_NETWORK || "devnet";
  const cluster = network === "mainnet-beta" ? "mainnet" : "devnet";

  const connection = getConnection();
  const wallet = loadWallet();

  console.log("Loading Raydium SDK...");
  const raydium = await Raydium.load({
    connection,
    cluster,
    owner: wallet,
    disableLoadToken: true,
    disableFeatureCheck: true,
  });

  console.log("Fetching CPMM fee configs from Raydium API...");
  const cpmmConfigs = await raydium.api.getCpmmConfigs();
  if (!cpmmConfigs || cpmmConfigs.length === 0) {
    throw new Error("No CPMM fee configs returned from Raydium API. Check network.");
  }
  const feeConfig = cpmmConfigs[0];
  console.log(`Using fee config #${feeConfig.index}: tradeFeeRate=${feeConfig.tradeFeeRate}`);

  const tokenAmountRaw = process.env.LP_TOKEN_AMOUNT || "500000000";
  const solAmountRaw = process.env.LP_SOL_AMOUNT || "1";

  const solLamports = Math.round(parseFloat(solAmountRaw) * 1e9);
  if (isNaN(solLamports) || solLamports <= 0) {
    throw new Error(`LP_SOL_AMOUNT must be a positive number, got: "${solAmountRaw}"`);
  }
  if (!/^\d+$/.test(tokenAmountRaw)) {
    throw new Error(`LP_TOKEN_AMOUNT must be a positive integer, got: "${tokenAmountRaw}"`);
  }

  const tokenAmountForLP = new BN(tokenAmountRaw).mul(new BN(10).pow(new BN(config.decimals)));
  const solAmountLamports = new BN(solLamports);

  console.log(`Creating CPMM pool: ${tokenAmountRaw} ${process.env.TOKEN_SYMBOL || "tokens"} + ${solAmountRaw} SOL`);
  console.log("⚠️  This will cost ~0.15 SOL protocol fee + network fees (on mainnet).");

  const txData = await raydium.cpmm.createPool({
    programId: CREATE_CPMM_POOL_PROGRAM,
    poolFeeAccount: CREATE_CPMM_POOL_FEE_ACC,
    mintA: {
      address: config.mintAddress,
      decimals: config.decimals,
      programId: TOKEN_PROGRAM_ID.toBase58(),
    },
    mintB: {
      address: WSOL_MINT,
      decimals: 9,
      programId: TOKEN_PROGRAM_ID.toBase58(),
    },
    mintAAmount: tokenAmountForLP,
    mintBAmount: solAmountLamports,
    startTime: new BN(0),
    feeConfig,
    ownerInfo: { useSOLBalance: true },
    associatedOnly: false,
    txVersion: TxVersion.V0,
    computeBudgetConfig: { units: 600000, microLamports: 100000 },
  });

  const { txId } = await txData.execute({ sendAndConfirm: true });
  const poolId = txData.extInfo.address.poolId.toBase58();
  console.log("✓ Pool created! Transaction:", txId);
  console.log("✓ Pool ID:", poolId);

  config.poolAddress = poolId;
  config.poolCreatedAt = new Date().toISOString();
  config.initialLiquiditySol = solAmountRaw;
  config.initialLiquidityTokens = tokenAmountRaw;
  fs.writeFileSync("./token-config.json", JSON.stringify(config, null, 2));
  console.log("✓ token-config.json updated with pool address");

  const clusterParam = network === "mainnet-beta" ? "" : `?cluster=${network}`;
  console.log(`\nRaydium: https://raydium.io/liquidity/pool/${poolId}`);
  console.log(`Jupiter: https://jup.ag/swap/SOL-${config.mintAddress}`);
  console.log(`Explorer: https://explorer.solana.com/tx/${txId}${clusterParam}`);
}

createPool().catch((err) => {
  console.error("Error:", err.message || err);
  process.exit(1);
});
