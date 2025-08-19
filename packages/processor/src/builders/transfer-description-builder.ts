import { EnrichedTransaction } from "helius-sdk";
import { SOL_MINT } from "../config";
import { TokenResolver } from "../interfaces/token-resolver";

/**
 * Represents an edge in the transfer graph.
 */
interface TransferEdge {
  from: string | null;
  to: string | null;
  token: string;
  amount: number;
}

/**
 * Class to build a transfer description using graph traversal.
 */
export class TransferDescriptionBuilder {
  private transaction: EnrichedTransaction;
  private tokenResolver: TokenResolver;

  // Graph representations
  private adjacencyList: Map<string, TransferEdge[]>;
  private reverseAdjacencyList: Map<string, TransferEdge[]>;
  private visitedEdges: Set<TransferEdge>;

  constructor(transaction: EnrichedTransaction, tokenResolver: TokenResolver) {
    this.transaction = transaction;
    this.tokenResolver = tokenResolver;
    this.adjacencyList = new Map();
    this.reverseAdjacencyList = new Map();
    this.visitedEdges = new Set<TransferEdge>();
  }

  /**
   * Builds the transfer graph from the transaction data.
   */
  private buildGraph(): void {
    const transfers: TransferEdge[] = [];

    if (this.transaction.tokenTransfers && this.transaction.tokenTransfers.length > 0) {
      this.transaction.tokenTransfers.forEach(transfer => {
        transfers.push({
          from: transfer.fromUserAccount,
          to: transfer.toUserAccount,
          amount: transfer.tokenAmount,
          token: transfer.mint,
        });
      });
    }
    else if (this.transaction.nativeTransfers && this.transaction.nativeTransfers.length > 0) {
      this.transaction.nativeTransfers.forEach(transfer => {
        transfers.push({
          from: transfer.fromUserAccount,
          to: transfer.toUserAccount,
          amount: transfer.amount / 1e9, // Convert lamports to SOL
          token: SOL_MINT,
        });
      });
    }

    // Build adjacency lists
    transfers.forEach(edge => {
      if (edge.from) {
        if (!this.adjacencyList.has(edge.from)) {
          this.adjacencyList.set(edge.from, []);
        }
        this.adjacencyList.get(edge.from)!.push(edge);
      }

      if (edge.to) {
        if (!this.reverseAdjacencyList.has(edge.to)) {
          this.reverseAdjacencyList.set(edge.to, []);
        }
        this.reverseAdjacencyList.get(edge.to)!.push(edge);
      }
    });
  }

  /**
   * Generates a description based on the transfer graph.
   * @param address The address of interest. If not provided, uses the first account in accountData.
   * @returns The generated description.
   */
  public async toString(address?: string): Promise<string> {
    if (!address) {
      if (this.transaction.accountData && this.transaction.accountData.length > 0) {
        address = this.transaction.accountData[0].account;
      } else {
        return '';
      }
    }

    this.buildGraph();

    const ourAddress = address;
    let message = '';

    if (this.adjacencyList.has(ourAddress)) {
      // Our address is a sender
      const totalResult = await this.processSender(ourAddress);
      message = totalResult;
    } else if (this.reverseAdjacencyList.has(ourAddress)) {
      // Our address is a receiver
      const totalResult = await this.processReceiver(ourAddress);
      message = totalResult;
    } else {
      // Our address is neither a sender nor receiver
      message = '';
    }

    return message;
  }

  /**
   * Processes the case where our address is a sender.
   * Traverses the graph to find all recipients and correctly accumulates amounts.
   * @param ourAddress Our address.
   * @returns The description message.
   */
  private async processSender(ourAddress: string): Promise<string> {
    const recipients = new Map<string, { amount: number; token: string }>();

    // Perform DFS traversal to find all recipients
    await this.traverseFromSender(ourAddress, Number.MAX_VALUE, '', recipients, new Set<string>());

    const tokenSymbols = new Set<string>();
    let totalAmount = 0;

    for (const [recipient, { amount, token }] of recipients.entries()) {
      totalAmount += amount;
      tokenSymbols.add(await this.getTokenSymbol(token));
    }

    let tokenSymbol = tokenSymbols.size === 1 ? Array.from(tokenSymbols)[0] : 'multiple tokens';

    if (recipients.size === 1) {
      const recipient = Array.from(recipients.keys())[0];
      const amount = recipients.get(recipient)!.amount;
      return `${ourAddress} transferred ${this.formatAmount(amount)} ${tokenSymbol} to ${recipient}.`;
    } else if (recipients.size > 1) {
      return `${ourAddress} transferred a total ${this.formatAmount(totalAmount)} ${tokenSymbol} to multiple accounts.`;
    } else {
      // No recipients found
      return '';
    }
  }

  /**
   * Helper method to traverse the graph from a sender and accumulate amounts.
   */
  private async traverseFromSender(
    currentAddress: string,
    currentAmount: number,
    currentToken: string,
    recipients: Map<string, { amount: number; token: string }>,
    visitedAddresses: Set<string>
  ): Promise<void> {
    visitedAddresses.add(currentAddress);

    const edges = this.adjacencyList.get(currentAddress) || [];

    if (edges.length === 0) {
      // No outgoing edges, current address is a recipient
      if (currentAddress !== null) {
        // Accumulate amounts for the recipient
        if (recipients.has(currentAddress)) {
          const existing = recipients.get(currentAddress)!;
          existing.amount += currentAmount;
        } else {
          recipients.set(currentAddress, { amount: currentAmount, token: currentToken });
        }
      }
    }

    for (const edge of edges) {
      // Only traverse unvisited addresses to prevent cycles
      if (edge.to && !visitedAddresses.has(edge.to)) {
        // The amount transferred is limited by the minimum amount along the path
        const amount = Math.min(currentAmount, edge.amount);
        await this.traverseFromSender(edge.to, amount, edge.token, recipients, new Set(visitedAddresses));
      }
    }
  }

  /**
   * Processes the case where our address is a receiver.
   * Traverses the reverse graph to find all original senders and correctly accumulates amounts.
   * @param ourAddress Our address.
   * @returns The description message.
   */
  private async processReceiver(ourAddress: string): Promise<string> {
    const senders = new Map<string, { amount: number; token: string }>();

    // Perform DFS traversal to find all original senders
    await this.traverseFromReceiver(ourAddress, Number.MAX_VALUE, '', senders, new Set<string>());

    const tokenSymbols = new Set<string>();
    let totalAmount = 0;

    for (const [sender, { amount, token }] of senders.entries()) {
      totalAmount += amount;
      tokenSymbols.add(await this.getTokenSymbol(token));
    }

    let tokenSymbol = tokenSymbols.size === 1 ? Array.from(tokenSymbols)[0] : 'multiple tokens';

    if (senders.size === 1) {
      const sender = Array.from(senders.keys())[0];
      const amount = senders.get(sender)!.amount;
      return `${ourAddress} received ${this.formatAmount(amount)} ${tokenSymbol} from ${sender}.`;
    } else if (senders.size > 1) {
      return `${ourAddress} received a total ${this.formatAmount(totalAmount)} ${tokenSymbol} from multiple accounts.`;
    } else {
      // No senders found
      return '';
    }
  }

  /**
   * Helper method to traverse the reverse graph from a receiver and accumulate amounts.
   */
  private async traverseFromReceiver(
    currentAddress: string,
    currentAmount: number,
    currentToken: string,
    senders: Map<string, { amount: number; token: string }>,
    visitedAddresses: Set<string>
  ): Promise<void> {
    visitedAddresses.add(currentAddress);

    const edges = this.reverseAdjacencyList.get(currentAddress) || [];

    if (edges.length === 0) {
      // No incoming edges, current address is an original sender
      if (currentAddress !== null) {
        // Accumulate amounts for the sender
        if (senders.has(currentAddress)) {
          const existing = senders.get(currentAddress)!;
          existing.amount += currentAmount;
        } else {
          senders.set(currentAddress, { amount: currentAmount, token: currentToken });
        }
      }
    }

    for (const edge of edges) {
      // Only traverse unvisited addresses to prevent cycles
      if (edge.from && !visitedAddresses.has(edge.from)) {
        // The amount received is limited by the minimum amount along the path
        const amount = Math.min(currentAmount, edge.amount);
        await this.traverseFromReceiver(edge.from, amount, edge.token, senders, new Set(visitedAddresses));
      }
    }
  }

  /**
   * Helper method to get the token symbol using TokenResolver.
   * @param token The token address.
   * @returns The token symbol.
   */
  private async getTokenSymbol(token: string): Promise<string> {
   
    // Use the tokenResolver to get the token information
    try {
      const tokenInfo = await this.tokenResolver.getTokenInfo(token);
      return tokenInfo.symbol;
    } catch (e) {
      return token;
    }
  }

  private formatAmount(amount: number): string {
    // Round the amount to 9 decimal places
    const roundedAmount = Math.round(amount * 1e9) / 1e9;
    // Format the amount to prevent scientific notation and remove trailing zeros
    return roundedAmount.toFixed(9).replace(/\.?0+$/, '');
  }
}