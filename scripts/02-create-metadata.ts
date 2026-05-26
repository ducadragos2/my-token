import { createUmi } from "@metaplex-foundation/umi-bundle-defaults";
import {
  createFungible,
  mplTokenMetadata,
} from "@metaplex-foundation/mpl-token-metadata";
import { irysUploader } from "@metaplex-foundation/umi-uploader-irys";
import {
  createSignerFromKeypair,
  signerIdentity,
  publicKey,
  percentAmount,
  createGenericFile,
} from "@metaplex-foundation/umi";
import * as fs from "fs";
import * as dotenv from "dotenv";
dotenv.config();

async function createMetadata() {
  const network = process.env.SOLANA_NETWORK || "devnet";
  const endpoint =
    network === "mainnet-beta"
      ? process.env.RPC_URL!
      : "https://api.devnet.solana.com";

  const umi = createUmi(endpoint)
    .use(mplTokenMetadata())
    .use(irysUploader());

  const rawKeypair = JSON.parse(
    fs.readFileSync(process.env.WALLET_KEYPAIR_PATH!, "utf-8")
  );
  const keypair = umi.eddsa.createKeypairFromSecretKey(new Uint8Array(rawKeypair));
  const signer = createSignerFromKeypair(umi, keypair);
  umi.use(signerIdentity(signer));

  const logoPath = process.env.TOKEN_LOGO_PATH || "./assets/logo.png";
  if (!fs.existsSync(logoPath)) {
    throw new Error(`Logo not found at ${logoPath}. Place your PNG at that path and retry.`);
  }

  console.log("Uploading logo to Arweave (via Irys)...");
  const imageBuffer = fs.readFileSync(logoPath);
  const [imageUri] = await umi.uploader.upload([
    createGenericFile(imageBuffer, "logo.png", { contentType: "image/png" }),
  ]);
  console.log("✓ Image URI:", imageUri);

  console.log("Uploading metadata JSON to Arweave...");
  const metadataUri = await umi.uploader.uploadJson({
    name: process.env.TOKEN_NAME!,
    symbol: process.env.TOKEN_SYMBOL!,
    description: process.env.TOKEN_DESCRIPTION!,
    image: imageUri,
    extensions: {
      website: process.env.TOKEN_WEBSITE || "",
      twitter: process.env.TOKEN_TWITTER || "",
      telegram: process.env.TOKEN_TELEGRAM || "",
    },
    tags: [],
  });
  console.log("✓ Metadata URI:", metadataUri);

  const config = JSON.parse(fs.readFileSync("./token-config.json", "utf-8"));
  const mint = publicKey(config.mintAddress);

  console.log("Creating on-chain metadata account...");
  const { signature } = await createFungible(umi, {
    mint,
    name: process.env.TOKEN_NAME!,
    symbol: process.env.TOKEN_SYMBOL!,
    uri: metadataUri,
    sellerFeeBasisPoints: percentAmount(0),
    isMutable: true,
  }).sendAndConfirm(umi);

  console.log("✓ Metadata tx:", Buffer.from(signature).toString("hex"));

  config.metadataUri = metadataUri;
  config.imageUri = imageUri;
  fs.writeFileSync("./token-config.json", JSON.stringify(config, null, 2));
  console.log("✓ token-config.json updated");

  const clusterParam = network === "mainnet-beta" ? "" : `?cluster=${network}`;
  console.log(`\nExplorer: https://explorer.solana.com/address/${config.mintAddress}${clusterParam}`);
}

createMetadata().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
