import { GrammyError, HttpError } from 'grammy';
import { MyContext } from '../sessions/session';
import { BotService } from '../services/botService';

/**
 * Command Structure
 */
interface Command {
  name: string;
  handler: (ctx: MyContext) => Promise<void>;
}

/**
 * Error Handler for Commands
 */
function errorHandler(err: GrammyError | HttpError, ctx: MyContext) {
  console.error(`Error while handling command: ${err}`);
  ctx.reply('An unexpected error occurred. Please try again later.');
}

/**
 * Define Commands
 * Accepts BotService as a parameter to utilize its methods within handlers.
 */
const defineCommands = (botService: BotService): Command[] => [
  {
    name: 'start',
    handler: async (ctx: MyContext) => {
      await botService.sendWelcomeMessage(ctx.from?.id || 0);
      // Open the main menu
      await ctx.menu.update();
      // Remove the immediate conversation initiation to prevent conflict
      // await ctx.conversation.enter('add-address-conversation'); // Commented out
    },
  },
  {
    name: 'help',
    handler: async (ctx: MyContext) => { // Changed Context to MyContext for consistency
      await botService.sendInfoMessage(ctx.from?.id || 0, 'Here is how to use the WalletSpy Bot...');
      // Optionally, open help menu
      // await ctx.menu.helpMenu();
    },
  },
  // Add more commands as needed
];

/**
 * Export a function that initializes and returns commands with their handlers.
 */
export default function getCommands(botService: BotService): Command[] {
  return defineCommands(botService);
}
