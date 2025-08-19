import { MessageQueueReceiver, RAWTRANSACTIONQUEUE } from 'shared';
import { EnrichedTransaction } from 'helius-sdk';
import { BuilderFactory } from './builders/builder-factory';
import { SolanaTokenResolver } from './services/solana-token-resolver';
import { TransactionProcessor } from './transactionProcessor';


const main = async () => {
  const builderFactory = new BuilderFactory();
  const tokenResolver = new SolanaTokenResolver();
  const processor = new TransactionProcessor(builderFactory, tokenResolver);

   const receiver = new MessageQueueReceiver<EnrichedTransaction>(
      RAWTRANSACTIONQUEUE,
      async (transaction: EnrichedTransaction) => {
        console.log(
          `Received transaction from queue: Type=${transaction.type}, Source=${transaction.source}, Signature=${transaction.signature.slice(0, 5)}`
        );
        await processor.process(transaction);
      }
    );

  console.log('Processor is listening to transactionQueue...');

  // Keep the process running indefinitely
  await new Promise<void>(() => {});
};

main().catch((error) => {
  console.error('Failed to start processor:', error);
  process.exit(1);
});