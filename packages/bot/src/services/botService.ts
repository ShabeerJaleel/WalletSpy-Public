import { Bot } from 'grammy';
import { EnrichedTransaction } from 'helius-sdk';
import { MyContext } from '../sessions/session';

/**
 * BotService is responsible for handling all interactions
 * between the bot and the users. It encapsulates methods
 * for sending various types of messages and alerts.
 */
export class BotService {
  constructor(private bot: Bot<MyContext>) {}

  /**
   * Sends a tracking alert to the user with transaction details.
   * @param userId - The Telegram user ID to send the alert to.
   * @param transaction - The transaction details to include in the alert.
   */
  async sendTrackingAlert(userId: number, transaction: EnrichedTransaction): Promise<void> {
    const message = this.formatTrackingAlert(transaction);
    try {
      await this.bot.api.sendMessage(userId, message, {
        parse_mode: 'HTML',
      });
      console.log(`Tracking alert sent to user ${userId} for transaction ${transaction.description}`);
    } catch (error) {
      console.error(`Failed to send tracking alert to user ${userId}:`, error);
    }
  }

  /**
   * Formats the tracking alert message with transaction details using HTML.
   * @param transaction - The transaction details to include in the message.
   * @returns A formatted string containing transaction information.
   */
  private formatTrackingAlert(transaction: EnrichedTransaction): string {
    return `
<b>Transaction Alert!</b>

🔹 <b>Transaction ID:</b> ${transaction.description}
🔹 <b>Amount:</b> ${transaction.description} SOL
🔹 <b>From:</b> ${transaction.description}
🔹 <b>To:</b> ${transaction.description}
🔹 <b>Timestamp:</b> ${new Date(transaction.description).toLocaleString()}

Thank you for using <b>WalletSpy</b>!
    `.trim();
  }

  /**
   * Sends a generic informational message to the user.
   * @param userId - The Telegram user ID to send the message to.
   * @param info - The informational message content.
   */
  async sendInfoMessage(userId: number, info: string): Promise<void> {
    try {
      await this.bot.api.sendMessage(userId, info, {
        parse_mode: 'HTML',
      });
      console.log(`Info message sent to user ${userId}`);
    } catch (error) {
      console.error(`Failed to send info message to user ${userId}:`, error);
    }
  }

  /**
   * Sends an error message to the user.
   * @param userId - The Telegram user ID to send the error message to.
   * @param error - The error message content.
   */
  async sendErrorMessage(userId: number, error: string): Promise<void> {
    try {
      await this.bot.api.sendMessage(userId, `⚠️ <b>Error:</b> ${error}`, {
        parse_mode: 'HTML',
      });
      console.log(`Error message sent to user ${userId}`);
    } catch (err) {
      console.error(`Failed to send error message to user ${userId}:`, err);
    }
  }

  /**
   * Sends a welcome message to the user upon starting the bot.
   * @param userId - The Telegram user ID to send the welcome message to.
   */
  async sendWelcomeMessage(userId: number): Promise<void> {
    const message = `
Welcome to <b>WalletSpy Bot</b>!

You can manage your wallets, view settings, and track your transactions seamlessly. Use the menu below to get started.
    `.trim();

    try {
      await this.bot.api.sendMessage(userId, message, {
        parse_mode: 'HTML',
      });
      console.log(`Welcome message sent to user ${userId}`);
    } catch (error) {
      console.error(`Failed to send welcome message to user ${userId}:`, error);
    }
  }

  /**
   * Sends a farewell message to the user upon stopping interaction.
   * @param userId - The Telegram user ID to send the farewell message to.
   */
  async sendFarewellMessage(userId: number): Promise<void> {
    const message = `
Thank you for using <b>WalletSpy Bot</b>! If you have any feedback or need assistance, feel free to reach out.
    `.trim();

    try {
      await this.bot.api.sendMessage(userId, message, {
        parse_mode: 'HTML',
      });
      console.log(`Farewell message sent to user ${userId}`);
    } catch (error) {
      console.error(`Failed to send farewell message to user ${userId}:`, error);
    }
  }

  // Add more methods as needed for different types of messages and interactions
}