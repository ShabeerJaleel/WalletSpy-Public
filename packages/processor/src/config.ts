import { TokenInfo } from "./types";

export const JUPITER_DCA_PROGRAM_ID = "DCA265Vj8a9CEuX1eb1LWRnDT7uK6q1xMipnNyatn23M";
export const SOL_MINT = 'So11111111111111111111111111111111111111112';

export const tokenInfoMap: Record<string, TokenInfo> = {
    'SOL': {
        symbol: 'SOL',
        name: 'Solana',
        decimals: 9
    },
    'SO11111111111111111111111111111111111111112': {
        symbol: 'SOL',
        name: 'Solana',
        decimals: 9
    },
    'So11111111111111111111111111111111111111111': {  // Add this entry
        symbol: 'SOL',
        name: 'Solana',
        decimals: 9
    }
};