import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { TransactionProcessor } from '../src/transactionProcessor';
import { EventQueue, InMemoryEventQueue } from '../src/eventQueue';
import { EnrichedTransaction } from 'helius-sdk';
import * as fs from 'fs';
import * as path from 'path';
import { BuilderFactory } from '../src/builders/builder-factory';
import { SolanaTokenResolver } from '../src/services/solana-token-resolver';
const baseDir = './input';

describe('Transaction Processing Integration', () => {
    let processor: TransactionProcessor;
    let queue: EventQueue<EnrichedTransaction>;
    let builderFactory: BuilderFactory;
    let tokenResolver: SolanaTokenResolver

    beforeEach(() => {
        queue = new InMemoryEventQueue<EnrichedTransaction>();
        builderFactory = new BuilderFactory();
        tokenResolver = new SolanaTokenResolver();
        processor = new TransactionProcessor(queue, builderFactory, tokenResolver);
    });

    // it('should process PumpFun transfer as swap', async () => {
    //     // Read test transaction from JSON file
  
    //     const txPath = path.join(__dirname, baseDir, 'swap_jupiter_4nqmH.json');
    //     const rawData = fs.readFileSync(txPath, 'utf8');
    //     const parsedData = JSON.parse(rawData);

    //     // Extract the 'original' EnrichedTransaction
    //     const transaction = parsedData.original as EnrichedTransaction;

    //     // Process actual transaction
    //     await  processor['processEvent'](transaction);

    //     // Get transformed transaction from queue
    //     //const result = await queue.dequeue();
        
    //     // Assert transformation results
    //     //expect(result.type).toBe('SWAP');
    //     //expect(result.source).toBe('PUMPFUN');
    //     expect(true).toBe(true);
    // });

    it('should process all transfer transactions correctly', async () => {
        const baseDir = 'input'; // Adjust the path to your test files directory
        const testDir = path.join(__dirname, baseDir);
    
        // Read all files starting with 'transfer_' and ending with '.json'
        const files = fs.readdirSync(testDir).filter(file => file.startsWith('transfer_') && file.endsWith('.json'));
    
        for (const file of files) {
          const txPath = path.join(testDir, file);
          const rawData = fs.readFileSync(txPath, 'utf8');
          const parsedData = JSON.parse(rawData);
    
          // Extract the 'original' EnrichedTransaction
          const transaction = parsedData.original as EnrichedTransaction;
    
          // Process the transaction
          const description = await processor['processEvent'](transaction);
    
          // Assertions
          // Replace the following assertions with actual expected values based on your test data
          expect(description).toBeDefined();
          //expect(description).not.toBe(''); // Ensure that a description is generated
    
          // Optional: Log the description for debugging
          console.log(`Processed ${file}: ${description}`);
        }
      });
});