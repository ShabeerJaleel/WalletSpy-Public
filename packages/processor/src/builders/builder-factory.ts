import { EnrichedTransaction, TransactionType } from 'helius-sdk';
import { TokenResolver } from '../interfaces/token-resolver';
import { TransferDescriptionBuilder } from './transfer-description-builder';
import { SwapDescriptionBuilder } from './swap-description-builder';
import { UnknownDescriptionBuilder } from './unknown-description-builder';

export class BuilderFactory {
    private builders: { canHandle: (tx: EnrichedTransaction) => boolean, builder: (tx: EnrichedTransaction, tokenResolver: TokenResolver) => any }[];
    private defaultBuilder: (tx: EnrichedTransaction, tokenResolver: TokenResolver) => any;

    constructor() {
        this.builders = [
            {
                canHandle: (tx: EnrichedTransaction) => tx.type === TransactionType.TRANSFER,
                builder: (tx: EnrichedTransaction, tokenResolver: TokenResolver) => new TransferDescriptionBuilder(tx, tokenResolver)
            },
            {
                canHandle: (tx: EnrichedTransaction) => tx.type === TransactionType.SWAP,
                builder: (tx: EnrichedTransaction, tokenResolver: TokenResolver) => new SwapDescriptionBuilder(tx, tokenResolver)
            }
            // Add more builders as needed
        ];

        this.defaultBuilder = (tx: EnrichedTransaction, tokenResolver: TokenResolver) => new UnknownDescriptionBuilder(tx, tokenResolver);
    }

    /**
     * Creates the appropriate builder based on the transaction type.
     * @param transaction The enriched transaction to build a description for.
     * @param tokenResolver The token resolver instance.
     * @returns An instance of a builder.
     */
    public create(transaction: EnrichedTransaction, tokenResolver: TokenResolver): any {
        for (const entry of this.builders) {
            if (entry.canHandle(transaction)) {
                return entry.builder(transaction, tokenResolver);
            }
        }
        return this.defaultBuilder(transaction, tokenResolver);
    }
}