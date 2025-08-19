import { EventQueue } from './eventQueue';
import { EnrichedTransaction, Source, TransactionType } from 'helius-sdk';
import { BuilderFactory } from './builders/builder-factory';
import { TokenResolver } from './interfaces/token-resolver';
import { FileHelper } from './utils/file-helper';
import { SourceEx } from './types';

export class TransactionProcessor {
  private readonly PUMP_FUN_PROGRAM_ID = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P';

  constructor(
    private readonly builderFactory: BuilderFactory,
    private readonly tokenResolver: TokenResolver
  ) {}


  async process(transaction: EnrichedTransaction): Promise<void> {
    try {
      const processedTx = this.preprocessTransaction(transaction);
      const builder = this.builderFactory.create(processedTx, this.tokenResolver);
      const result =  await builder.toString();
      await this.saveEvent(processedTx, result);
    } catch (error) {
      console.error('Error processing event:', error);
    }
  }

  private preprocessTransaction(tx: EnrichedTransaction): EnrichedTransaction {
    // Check for known DEX patterns
    if (this.isUnrecognizedDexTransaction(tx)) {
        return {
            ...tx,
            type: TransactionType.SWAP,
            source: this.determineDexSource(tx) as Source
        };
    }

    return tx;
  }

  private isUnrecognizedDexTransaction(tx: EnrichedTransaction): boolean {
      return tx.accountData.some(acc => acc.account === this.PUMP_FUN_PROGRAM_ID);
  }

  private determineDexSource(tx: EnrichedTransaction): SourceEx {
      if (tx.accountData.some(acc => acc.account === this.PUMP_FUN_PROGRAM_ID)) {
          return 'PUMPFUN';
      }
      return 'UNKNOWN_DEX';
  }

  private async saveEvent(enrichedTransaction: EnrichedTransaction, 
    description: string): Promise<void> {

    const filename = this.generateFilename(enrichedTransaction);
    var serializedData = {
      descccc: enrichedTransaction.description,
      builder: description,
      original: enrichedTransaction
    };

    await FileHelper.save(filename, serializedData);
  }

  private generateFilename(event: EnrichedTransaction): string {
      const type = event.type.toLowerCase();
      const source = event.source.toLowerCase();
      const signaturePrefix = event.signature.substring(0, 5);
      return `${type}_${source}_${signaturePrefix}.json`;
  }
}