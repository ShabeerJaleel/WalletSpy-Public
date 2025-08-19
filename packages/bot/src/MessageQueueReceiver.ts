import { MessageQueueReceiver, RAWTRANSACTIONQUEUE } from 'shared';
import { EnrichedTransaction } from 'helius-sdk';
import { MyContext } from './sessions/session';
import { BotService } from './services/botService';
import { Bot } from 'grammy';

export class BotMessageQueueReceiver {
  private receiver: MessageQueueReceiver<EnrichedTransaction>;

  constructor(private bot: Bot<MyContext>, private botService: BotService) {
    this.receiver = new MessageQueueReceiver<EnrichedTransaction>(
      RAWTRANSACTIONQUEUE,
      async (transaction: EnrichedTransaction) => {
        // Implement logic to map transaction to user ID
        const userId = this.mapTransactionToUserId(transaction);
        if (userId) {
          await this.botService.sendTrackingAlert(userId, transaction);
        } else {
          console.warn(`No user found for transaction: ${transaction.description}`);
        }
      }
    );
  }

  private mapTransactionToUserId(transaction: EnrichedTransaction): number | null {
    // TODO: Replace with actual logic to determine the user ID based on the transaction
    // Example:
    // const user = await this.userService.findUserByTransaction(transaction);
    // return user ? user.id : null;
    return null; // Placeholder implementation
  }

  async close(): Promise<void> {
    await this.receiver.close();
    console.log('MessageQueueReceiver closed.');
  }
}
