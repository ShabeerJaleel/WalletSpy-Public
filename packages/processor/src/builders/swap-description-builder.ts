import { EnrichedTransaction, TokenTransfer, NativeTransfer, AccountData } from "helius-sdk";
import { TokenResolver } from "../interfaces/token-resolver";
import { SOL_MINT } from "../config";

/**
 * Represents a single swap detail.
 */
interface SwapDetail {
  fromAmount: number;
  fromToken: string;
  toAmount: number;
  toToken: string;
  dex?: string;
  prefix?: string;
  suffix?: string;
}

/**
 * Represents a swap description for a specific address.
 */
interface SwapDescription {
  address: string;
  swaps: SwapDetail[];
  customAdds: string[];
}

/**
 * Fluent builder class for constructing swap descriptions.
 */
export class SwapDescriptionBuilder {
  private descriptions: SwapDescription[] = [];
  private currentDescription?: SwapDescription;

  constructor(
    private transaction: EnrichedTransaction,
    private tokenResolver: TokenResolver
  ) {}

  /**
   * Starts building a description for a specific tracked address.
   * If not called, the first account in accountData will be used.
   * @param address - The tracked wallet address.
   * @returns The builder instance for chaining.
   */
  public with(address: string): this {
    // Filter tokenTransfers related to the specified address
    const relevantTokenTransfers = this.transaction.tokenTransfers?.filter(
      (transfer) => transfer.fromUserAccount === address || transfer.toUserAccount === address
    ) || [];

    if (relevantTokenTransfers.length === 0 && (!this.transaction.nativeTransfers || this.transaction.nativeTransfers.length === 0)) {
      throw new Error(`Address ${address} is not present in the transaction.`);
    }

    // Initialize a new description for this address
    this.currentDescription = {
      address,
      swaps: [],
      customAdds: [],
    };
    this.descriptions.push(this.currentDescription);
    return this;
  }

  /**
   * Identifies and records swap actions for the current address.
   * Handles both simple swaps and more complex scenarios.
   * @param prefix Optional prefix for the swap description.
   * @param suffix Optional suffix for the swap description.
   * @returns The builder instance for chaining.
   */
  public swap(prefix: string = '', suffix: string = ''): this {
    if (!this.currentDescription) {
      throw new Error('No address selected. Use with(address) first.');
    }

    const address = this.currentDescription.address;
    const { tokenTransfers = [], nativeTransfers = [], accountData = [] } = this.transaction;

    if (tokenTransfers.length >= 2) {
      // Scenario 1: Multiple Token Transfers (Simple Swap)
      this.processMultipleTokenTransfers(address, tokenTransfers, prefix, suffix);
    } else if (tokenTransfers.length === 1) {
      // Scenario 2: Single Token Transfer with Native Transfers or Balance Change
      this.processSingleTokenTransfer(address, tokenTransfers[0], nativeTransfers, accountData, prefix, suffix);
    } else {
      throw new Error(`Unsupported number of token transfers for address ${address}.`);
    }

    return this;
  }

  /**
   * Adds a custom string or additional information to the current swap description.
   * @param custom - Custom string or information to add.
   * @returns The builder instance for chaining.
   */
  public add(custom: string): this {
    if (!this.currentDescription) {
      throw new Error('No address selected. Use with(address) first.');
    }
    this.currentDescription.customAdds.push(custom);
    return this;
  }

  /**
   * Adds hold information to the current description.
   * @param info - Hold information string (can include HTML or emojis).
   * @returns The builder instance for chaining.
   */
  public hold(info: string): this {
    if (!this.currentDescription) {
      throw new Error('No address selected. Use with(address) first.');
    }
    // Assuming 'hold' is a new property added to SwapDescription
    // If not, you may need to adjust the SwapDescription interface accordingly
    // For now, we'll push it to customAdds
    this.currentDescription.customAdds.push(info);
    return this;
  }

  /**
   * Compiles all swap descriptions into human-readable sentences.
   * If with(address) is not called, uses the first account in accountData.
   * @returns The final description string.
   */
  public async toString(): Promise<string> {
    if (this.descriptions.length === 0) {
      // Use the first account in accountData if with() was not called
      const address = this.transaction.accountData?.[0]?.account;
      if (address) {
        this.with(address).swap();
      } else {
        return '';
      }
    }

    const sentences: string[] = [];

    for (const desc of this.descriptions) {
      for (const swap of desc.swaps) {
        let sentence = '';

        if (swap.prefix) {
          sentence += `${swap.prefix} `;
        }

        const fromTokenInfo = await this.tokenResolver.getTokenInfo(swap.fromToken);
        const toTokenInfo = await this.tokenResolver.getTokenInfo(swap.toToken);

        const formattedFromAmount = parseFloat(swap.fromAmount.toFixed(9)).toString();
        const formattedToAmount = parseFloat(swap.toAmount.toFixed(9)).toString();

        sentence += `${desc.address} swapped ${formattedFromAmount} ${fromTokenInfo.symbol} for ${formattedToAmount} ${toTokenInfo.symbol}`;

        if (swap.suffix) {
          sentence += ` ${swap.suffix}`;
        }

        if (desc.customAdds.length > 0) {
          sentence += ` ${desc.customAdds.join(' ')}`;
        }

        sentences.push(sentence.trim());
      }

      if (desc.customAdds.length > 0) {
        sentences.push(desc.customAdds.join(' '));
      }
    }

    return sentences.join('\n');
  }

  /**
   * Processes multiple token transfers to identify swaps.
   * @param address - The user's wallet address.
   * @param tokenTransfers - Array of token transfers.
   * @param prefix - Optional prefix for the swap description.
   * @param suffix - Optional suffix for the swap description.
   */
  private processMultipleTokenTransfers(address: string, tokenTransfers: TokenTransfer[], prefix: string, suffix: string): void {
    const sentTransfers = tokenTransfers.filter(t => t.fromUserAccount === address);
    const receivedTransfers = tokenTransfers.filter(t => t.toUserAccount === address);

    sentTransfers.forEach(sent => {
      const correspondingReceived = receivedTransfers.find(r => r.mint !== sent.mint);
      if (correspondingReceived) {
        this.currentDescription!.swaps.push({
          fromAmount: sent.tokenAmount,
          fromToken: sent.mint,
          toAmount: correspondingReceived.tokenAmount,
          toToken: correspondingReceived.mint,
          dex: this.transaction.source, // Assuming source contains the DEX name
          prefix,
          suffix,
        });
      }
    });
  }

  /**
   * Processes a single token transfer, looking for corresponding native transfers or balance changes.
   * @param address - The user's wallet address.
   * @param tokenTransfer - The single token transfer.
   * @param nativeTransfers - Array of native transfers.
   * @param accountData - Array of account data including balance changes.
   * @param prefix - Optional prefix for the swap description.
   * @param suffix - Optional suffix for the swap description.
   */
  private processSingleTokenTransfer(
    address: string,
    tokenTransfer: TokenTransfer,
    nativeTransfers: NativeTransfer[],
    accountData: AccountData[],
    prefix: string,
    suffix: string
  ): void {
    let relatedNativeTransfer: NativeTransfer | undefined;

    // Attempt to find corresponding native transfer
    relatedNativeTransfer = nativeTransfers.find(
      (nt) =>
        (nt.fromUserAccount === tokenTransfer.toUserAccount && nt.toUserAccount === address) ||
        (nt.fromUserAccount === address && nt.toUserAccount === tokenTransfer.fromUserAccount)
    );

    if (relatedNativeTransfer) {
      this.addSwapDetail(tokenTransfer, relatedNativeTransfer, prefix, suffix);
    } else {
      // Fallback to nativeBalanceChange in accountData
      relatedNativeTransfer = this.findRelatedNativeTransferFromBalanceChange(address, tokenTransfer, accountData);
      if (relatedNativeTransfer) {
        this.addSwapDetail(tokenTransfer, relatedNativeTransfer, prefix, suffix);
      } else {
        throw new Error(`No corresponding native transfer or balance change found for the token transfer of address ${address}.`);
      }
    }
  }

  /**
   * Finds a related native transfer based on balance changes in accountData.
   * @param address - The user's wallet address.
   * @param tokenTransfer - The token transfer involved in the swap.
   * @param accountData - Array of account data including balance changes.
   * @returns The related native transfer if found; otherwise, undefined.
   */
  private findRelatedNativeTransferFromBalanceChange(
    address: string,
    tokenTransfer: TokenTransfer,
    accountData: AccountData[]
  ): NativeTransfer | undefined {
    // Determine the other account involved in the token transfer
    const otherAccount = tokenTransfer.fromUserAccount === address
      ? tokenTransfer.toUserAccount
      : tokenTransfer.fromUserAccount;

    // Find account data for the other account
    const otherAccountData = accountData.find(ad => ad.account === otherAccount);
    if (!otherAccountData) {
      return undefined;
    }

    // Check nativeBalanceChange
    if (otherAccountData.nativeBalanceChange) {
      // Create a synthetic NativeTransfer based on the balance change
      const syntheticNativeTransfer: NativeTransfer = {
        amount: Math.abs(otherAccountData.nativeBalanceChange),
        fromUserAccount: otherAccountData.nativeBalanceChange < 0 ? otherAccount : address,
        toUserAccount: otherAccountData.nativeBalanceChange < 0 ? address : otherAccount,
      };
      return syntheticNativeTransfer;
    }

    return undefined;
  }

  /**
   * Adds a swap detail based on token and native transfers.
   * @param tokenTransfer - The token transfer involved in the swap.
   * @param nativeTransfer - The native transfer involved in the swap.
   * @param prefix - Optional prefix for the swap description.
   * @param suffix - Optional suffix for the swap description.
   */
  private addSwapDetail(tokenTransfer: TokenTransfer, nativeTransfer: NativeTransfer, prefix: string, suffix: string): void {
    const isUserSender = tokenTransfer.fromUserAccount === this.currentDescription!.address;
    const fromAmount = isUserSender ? tokenTransfer.tokenAmount : nativeTransfer.amount / 1e9;
    const fromToken = isUserSender ? tokenTransfer.mint : 'SOL';
    const toAmount = isUserSender ? nativeTransfer.amount / 1e9 : tokenTransfer.tokenAmount;
    const toToken = isUserSender ? 'SOL' : tokenTransfer.mint;

    this.currentDescription!.swaps.push({
      fromAmount,
      fromToken,
      toAmount,
      toToken,
      dex: this.transaction.source,
      prefix,
      suffix,
    });
  }
}