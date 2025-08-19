import { Connection, PublicKey } from "@solana/web3.js";
import * as fs from 'fs/promises';
import * as path from 'path';
import { Buffer } from 'buffer';
import { TokenResolver } from "../interfaces/token-resolver";
import { TokenInfo } from "../types";
import { tokenInfoMap } from "../config";

const TOKEN_METADATA_PROGRAM_ID = new PublicKey('metaqbxxUerdq28cj1RbAWkYQm3ybzjb6a8bt518x1s');

const TOKEN_CACHE_FILE = './data/token-cache.json';
const RPC_ENDPOINTS = [
    'https://solana-api.instantnodes.io/{API_KEY}',
    'https://rpc.shyft.to?api_key={API_KEY}',
    // Add more endpoints as needed
];

export class SolanaTokenResolver implements TokenResolver {
    // Static cache shared across all instances
    private static tokenCache: Record<string, TokenInfo> = { ...tokenInfoMap };

    // Static map to track in-flight fetch promises
    private static inFlightFetches: Map<string, Promise<TokenInfo>> = new Map();

    // Pool of RPC connections
    private static connections: Connection[] = RPC_ENDPOINTS.map(endpoint => new Connection(endpoint, 'confirmed'));

    // Index for Round-Robin selection
    private static currentConnectionIndex: number = 0;

    constructor() {
        // No instance-specific initialization required
    }

    /**
     * Resolves a token address to its corresponding TokenInfo.
     * Utilizes a static cache and ensures thread-safe fetches with connection rotation.
     * @param tokenAddress - The address of the token.
     * @returns The TokenInfo of the token.
     */
    public async getTokenInfo(tokenAddress: string): Promise<TokenInfo> {
        // Check if the token is already in the cache
        if (SolanaTokenResolver.tokenCache[tokenAddress]) {
            return SolanaTokenResolver.tokenCache[tokenAddress];
        }

        // Check if there's an ongoing fetch for this token
        if (SolanaTokenResolver.inFlightFetches.has(tokenAddress)) {
            return SolanaTokenResolver.inFlightFetches.get(tokenAddress)!;
        }

        // Initiate the fetch and store the promise in the in-flight map
        const fetchPromise = this.fetchTokenInfoWithRetry(tokenAddress)
            .then((tokenInfo) => {
                // On successful fetch, store in cache
                SolanaTokenResolver.tokenCache[tokenAddress] = tokenInfo;
                SolanaTokenResolver.inFlightFetches.delete(tokenAddress);
                return tokenInfo;
            })
            .catch((error) => {
                // On failure, remove from in-flight map and propagate the error
                SolanaTokenResolver.inFlightFetches.delete(tokenAddress);
                throw error;
            });

        SolanaTokenResolver.inFlightFetches.set(tokenAddress, fetchPromise);
        return fetchPromise;
    }

    /**
     * Fetches token information from the Solana blockchain with connection rotation.
     * @param tokenAddress - The address of the token.
     * @returns The TokenInfo of the token.
     */
    private async fetchTokenInfoWithRetry(tokenAddress: string, retryCount: number = 0): Promise<TokenInfo> {
        const MAX_RETRIES = RPC_ENDPOINTS.length;

        if (retryCount >= MAX_RETRIES) {
            throw new Error(`Failed to fetch token info for ${tokenAddress} after ${MAX_RETRIES} attempts.`);
        }

        const connection = SolanaTokenResolver.getNextConnection();

        try {
            return await this.fetchTokenInfo(tokenAddress, connection);
        } catch (error) {
            console.warn(`Attempt ${retryCount + 1} failed for token ${tokenAddress} using endpoint ${connection.rpcEndpoint}. Retrying...`);
            return this.fetchTokenInfoWithRetry(tokenAddress, retryCount + 1);
        }
    }

    /**
     * Fetches token information from a specific Solana connection.
     * @param tokenAddress - The address of the token.
     * @param connection - The Solana connection to use.
     * @returns The TokenInfo of the token.
     */
    private async fetchTokenInfo(tokenAddress: string, connection: Connection): Promise<TokenInfo> {
        try {
            const mintPubkey = new PublicKey(tokenAddress);
            const [metadataPDA] = PublicKey.findProgramAddressSync(
                [
                    Buffer.from('metadata'),
                    TOKEN_METADATA_PROGRAM_ID.toBuffer(),
                    mintPubkey.toBuffer(),
                ],
                TOKEN_METADATA_PROGRAM_ID
            );

            const accountInfo = await connection.getAccountInfo(metadataPDA);
            if (!accountInfo) {
                throw new Error(`No metadata found for token address: ${tokenAddress}`);
            }

            // Decode metadata to extract TokenInfo using the existing decodeMetadata function
            const decoded = SolanaTokenResolver.decodeMetadata(accountInfo.data);
            if (!decoded.name || !decoded.symbol) {
                throw new Error(`Incomplete token metadata for address: ${tokenAddress}`);
            }

            return {
                symbol: decoded.symbol,
                name: decoded.name,
                uri: decoded.uri,
                address: tokenAddress,
                // Add other fields if available
            };
        } catch (error) {
            console.error(`Error fetching token info for ${tokenAddress}:`, error);
            throw new Error(`Unable to fetch token info for address: ${tokenAddress}`);
        }
    }

    /**
     * Decodes the token metadata buffer to extract name, symbol, and uri.
     * @param buffer - The buffer containing token metadata.
     * @returns An object with name, symbol, and uri.
     */
    private static decodeMetadata(buffer: Buffer): { name: string, symbol: string, uri: string } {
        let index = 65; // Skip discriminator, authority, and mint

        const nameLength = buffer.readUInt32LE(index);
        index += 4;
        const name = buffer.slice(index, index + nameLength).toString().replace(/\0+$/, '');
        index += nameLength;

        const symbolLength = buffer.readUInt32LE(index);
        index += 4;
        const symbol = buffer.slice(index, index + symbolLength).toString().replace(/\0+$/, '');
        index += symbolLength;

        const uriLength = buffer.readUInt32LE(index);
        index += 4;
        const uri = buffer.slice(index, index + uriLength).toString().replace(/\0+$/, '');

        return { name, symbol, uri };
    }

    /**
     * Selects the next connection from the pool using Round-Robin strategy.
     * @returns The selected Solana Connection instance.
     */
    private static getNextConnection(): Connection {
        const connection = SolanaTokenResolver.connections[SolanaTokenResolver.currentConnectionIndex];
        SolanaTokenResolver.currentConnectionIndex = (SolanaTokenResolver.currentConnectionIndex + 1) % SolanaTokenResolver.connections.length;
        return connection;
    }

    /**
     * Loads the token cache from a JSON file.
     * Useful for initializing the cache with known tokens.
     */
    public static async loadCache(): Promise<void> {
        try {
            const data = await fs.readFile(TOKEN_CACHE_FILE, 'utf-8');
            const parsedCache: Record<string, TokenInfo> = JSON.parse(data);
            SolanaTokenResolver.tokenCache = { ...SolanaTokenResolver.tokenCache, ...parsedCache };
        } catch (error) {
            console.warn('Token cache file not found or invalid. Using default tokens.');
        }
    }

    /**
     * Saves the current token cache to a JSON file.
     * Useful for persisting fetched tokens.
     */
    public static async saveCache(): Promise<void> {
        try {
            const data = JSON.stringify(SolanaTokenResolver.tokenCache, null, 2);
            await fs.writeFile(TOKEN_CACHE_FILE, data, 'utf-8');
        } catch (error) {
            console.error('Error saving token cache:', error);
        }
    }
}


// Initialize on module load
SolanaTokenResolver.loadCache().catch(console.error);