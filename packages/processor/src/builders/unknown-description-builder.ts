import { EnrichedTransaction } from "helius-sdk";
import { TokenResolver } from "../interfaces/token-resolver";

/**
 * Represents a single unknown transaction description.
 */
interface UnknownDescription {
  address: string;
  transfers: {
    from: string;
    to: string;
    amount: number;
    token: string;
    prefix?: string;
    suffix?: string;
  }[];
  customAdds: string[];
}

/**
 * Fluent builder class for constructing unknown transaction descriptions.
 */
export class UnknownDescriptionBuilder {
  private descriptions: UnknownDescription[] = [];
  private currentDescription?: UnknownDescription;

  constructor(
    private transaction: EnrichedTransaction,
    private tokenResolver: TokenResolver
  ) {}

  /**
   * Initializes a description for a specific address.
   * @param address The address involved in the transaction.
   * @returns The builder instance for chaining.
   */
  public with(address: string): this {
    const isInTransaction = this.transaction.tokenTransfers?.some(
      (transfer) => transfer.fromUserAccount === address || transfer.toUserAccount === address
    ) || this.transaction.nativeTransfers?.some(
      (transfer) => transfer.fromUserAccount === address || transfer.toUserAccount === address
    );

    if (!isInTransaction) {
      throw new Error(`Address ${address} is not present in the transaction.`);
    }

    this.currentDescription = {
      address,
      transfers: [],
      customAdds: []
    };
    this.descriptions.push(this.currentDescription);
    return this;
  }

  /**
   * Handles unknown transfer actions for the current address.
   * @param prefix Optional prefix for the description.
   * @param suffix Optional suffix for the description.
   * @returns The builder instance for chaining.
   */
  public unknown(prefix: string = '', suffix: string = ''): this {
    if (!this.currentDescription) {
      throw new Error('No address selected. Use with(address) first.');
    }

    const address = this.currentDescription.address;

    // Process token transfers involving the address
    this.transaction.tokenTransfers?.forEach(transfer => {
      if (transfer.fromUserAccount === address || transfer.toUserAccount === address) {
        this.currentDescription!.transfers.push({
          from: transfer.fromUserAccount || "Unknown",
          to: transfer.toUserAccount || "Unknown",
          amount: transfer.tokenAmount,
          token: transfer.mint,
          prefix,
          suffix
        });
      }
    });

    // Process native transfers involving the address
    this.transaction.nativeTransfers?.forEach(transfer => {
      if (transfer.fromUserAccount === address || transfer.toUserAccount === address) {
        this.currentDescription!.transfers.push({
          from: transfer.fromUserAccount || "Unknown",
          to: transfer.toUserAccount || "Unknown",
          amount: transfer.amount / 1e9, // Convert lamports to SOL
          token: "SOL",
          prefix,
          suffix
        });
      }
    });

    return this;
  }

  /**
   * Adds a custom string or HTML artifact to the current description.
   * @param custom Custom description to add.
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
   * Compiles all descriptions into human-readable sentences.
   * @returns The final description string.
   */
  public async toString(): Promise<string> {
    if (this.descriptions.length === 0 && this.transaction.feePayer) {
      this.with(this.transaction.feePayer).unknown();
    }

    const sentences: string[] = [];

    for (const desc of this.descriptions) {
      for (const transfer of desc.transfers) {
        let sentence = '';

        if (transfer.prefix) {
          sentence += `${transfer.prefix} `;
        }

        const tokenInfo = transfer.token !== "SOL" 
          ? await this.tokenResolver.getTokenInfo(transfer.token)
          : { symbol: "SOL" };

        sentence += `${transfer.from} transferred ${transfer.amount} ${tokenInfo.symbol} to ${transfer.to}`;

        if (transfer.suffix) {
          sentence += ` ${transfer.suffix}`;
        }

        sentences.push(sentence.trim());
      }

      if (desc.customAdds.length > 0) {
        sentences.push(desc.customAdds.join(' '));
      }
    }

    return sentences.join('\n');
  }
}