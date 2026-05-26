import { WalletButton } from "@/components/WalletButton";
import { TokenStats } from "@/components/TokenStats";

const TOKEN_NAME = process.env.NEXT_PUBLIC_TOKEN_NAME || "My Token";
const TOKEN_SYMBOL = process.env.NEXT_PUBLIC_TOKEN_SYMBOL || "MYTKN";
const TOKEN_DESCRIPTION =
  process.env.NEXT_PUBLIC_TOKEN_DESCRIPTION || "A legitimate token built on Solana";
const MINT_ADDRESS = process.env.NEXT_PUBLIC_MINT_ADDRESS || "";
const JUPITER_URL = MINT_ADDRESS
  ? `https://jup.ag/swap/SOL-${MINT_ADDRESS}`
  : "https://jup.ag";
const RAYDIUM_URL = MINT_ADDRESS
  ? `https://raydium.io/swap/?outputMint=${MINT_ADDRESS}`
  : "https://raydium.io";
const DEXSCREENER_URL = MINT_ADDRESS
  ? `https://dexscreener.com/solana/${MINT_ADDRESS}`
  : "https://dexscreener.com";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-8">
      <div className="max-w-2xl w-full space-y-8">
        <header className="text-center space-y-4">
          <img
            src="/logo.png"
            alt={`${TOKEN_NAME} logo`}
            className="w-24 h-24 rounded-full mx-auto object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
            }}
          />
          <h1 className="text-5xl font-bold tracking-tight">{TOKEN_NAME}</h1>
          <p className="text-2xl font-semibold text-purple-400">${TOKEN_SYMBOL}</p>
          <p className="text-gray-400 text-lg max-w-md mx-auto">{TOKEN_DESCRIPTION}</p>
        </header>

        <div className="flex justify-center">
          <WalletButton />
        </div>

        <TokenStats />

        <div className="flex flex-wrap gap-3 justify-center">
          <a
            href={JUPITER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            Buy on Jupiter
          </a>
          <a
            href={RAYDIUM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            Buy on Raydium
          </a>
          <a
            href={DEXSCREENER_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-gray-700 hover:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition-colors"
          >
            DexScreener
          </a>
        </div>

        {MINT_ADDRESS && (
          <div className="bg-gray-800 rounded-xl p-4 border border-gray-700">
            <p className="text-gray-400 text-xs uppercase tracking-wide mb-1">
              Contract Address
            </p>
            <p className="font-mono text-xs break-all text-purple-300 select-all">
              {MINT_ADDRESS}
            </p>
          </div>
        )}

        <footer className="text-center text-gray-600 text-xs pb-4">
          Built on Solana
        </footer>
      </div>
    </main>
  );
}
