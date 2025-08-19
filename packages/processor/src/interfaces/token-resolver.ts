import { TokenInfo } from "../types";

export interface TokenResolver {
  /**
   * Resolves a token address to its corresponding name.
   * @param tokenAddress - The address of the token.
   * @returns The name of the token.
   */
  getTokenInfo(tokenAddress: string): Promise<TokenInfo>;
}