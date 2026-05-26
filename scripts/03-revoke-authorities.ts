import {
  setAuthority,
  AuthorityType,
} from "@solana/spl-token";
import { PublicKey } from "@solana/web3.js";
import * as fs from "fs";
import * as dotenv from "dotenv";
import { getConnection } from "./utils/connection";
import { loadWallet } from "./utils/wallet";

dotenv.config();

async function revokeAuthorities() {
  if (!fs.existsSync("./token-config.json")) {
    throw new Error("token-config.json not found. Run script 01-create-token.ts first.");
  }
  const config = JSON.parse(fs.readFileSync("./token-config.json", "utf-8"));
  if (!config.mintAddress) {
    throw new Error("mintAddress missing from token-config.json. Run script 01-create-token.ts first.");
  }

  const connection = getConnection();
  const wallet = loadWallet();
  const mint = new PublicKey(config.mintAddress);

  const args = process.argv.slice(2);
  const revokeMint = args.includes("--mint") || args.includes("--all");
  const revokeFreeze = args.includes("--freeze") || args.includes("--all");

  if (!revokeMint && !revokeFreeze) {
    console.log("Usage:");
    console.log("  npx tsx scripts/03-revoke-authorities.ts --mint    # revoke mint authority");
    console.log("  npx tsx scripts/03-revoke-authorities.ts --freeze  # revoke freeze authority");
    console.log("  npx tsx scripts/03-revoke-authorities.ts --all     # revoke both");
    process.exit(0);
  }

  console.log("⚠️  WARNING: Authority revocation is IRREVERSIBLE.");
  console.log("    Mint:", mint.toBase58());
  console.log("    Network:", config.network || process.env.SOLANA_NETWORK || "devnet");
  console.log("    Revoking:", [revokeMint && "mint", revokeFreeze && "freeze"].filter(Boolean).join(", "));
  console.log("");

  if (revokeMint) {
    try {
      const sig = await setAuthority(
        connection,
        wallet,
        mint,
        wallet.publicKey,
        AuthorityType.MintTokens,
        null
      );
      console.log("✓ Mint authority revoked. Tx:", sig);
      config.mintAuthorityRevoked = true;
      config.mintAuthorityRevokedTx = sig;
    } catch (err: any) {
      if (err.message?.includes("already") || err.message?.includes("authority")) {
        console.log("ℹ️  Mint authority may already be revoked:", err.message);
      } else {
        throw err;
      }
    }
  }

  if (revokeFreeze) {
    try {
      const sig = await setAuthority(
        connection,
        wallet,
        mint,
        wallet.publicKey,
        AuthorityType.FreezeAccount,
        null
      );
      console.log("✓ Freeze authority revoked. Tx:", sig);
      config.freezeAuthorityRevoked = true;
      config.freezeAuthorityRevokedTx = sig;
    } catch (err: any) {
      if (err.message?.includes("already") || err.message?.includes("authority")) {
        console.log("ℹ️  Freeze authority may already be revoked:", err.message);
      } else {
        throw err;
      }
    }
  }

  fs.writeFileSync("./token-config.json", JSON.stringify(config, null, 2));
  console.log("✓ token-config.json updated with revocation records");
}

revokeAuthorities().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
