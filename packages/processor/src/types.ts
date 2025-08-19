import { EnrichedTransaction, TransactionType } from "helius-sdk";
import { ProtonTransaction } from "./lib/xray";

import { Source } from 'helius-sdk';

export type SourceEx = Source | 'PUMPFUN' | 'UNKNOWN_DEX';

export interface TokenInfo {
  symbol: string;
  name: string;
  decimals?: number;
  address?: string;
  uri?: string;
}

// Swap-specific data
export interface SwapData {
  isDCA: boolean;
}

// Transfer-specific data
export interface TransferData {
}

export interface TransformedTransactionBase {
    type: TransactionType | string;
    description: string;
    originalDescription?: string;
    transaction: ProtonTransaction;
    additional?: Record<string, any>;
  }

  // Specific Transaction Interfaces
export interface SwapTransaction extends TransformedTransactionBase {
  type: TransactionType.SWAP;
  data: SwapData;
}

export interface TransferTransaction extends TransformedTransactionBase {
  type: TransactionType.TRANSFER;
  data: TransferData;
}

// Default Transaction Interface for Unhandled Types
export interface DefaultTransaction extends TransformedTransactionBase {
  type: string; // Any other type as string
  data?: Record<string, any>;
}

export type TransformedTransaction =
  | SwapTransaction
  | TransferTransaction
  | DefaultTransaction;

export interface EventTransformer {
    transform(event: EnrichedTransaction): Promise<TransformedTransaction>;
    canHandle(eventType: string): boolean; 
}