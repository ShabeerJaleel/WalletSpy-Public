import { Bot } from 'grammy';
import { menuMiddleware } from './menus/mainMenu';
import { conversations, createConversation } from '@grammyjs/conversations';
import { sessionMiddleware, MyContext } from './sessions/session';
import { BotService } from './services/botService';
import { BotMessageQueueReceiver } from './MessageQueueReceiver';
import { BOT_TOKEN } from './utils/env';
import { addAddressConversation } from './conversations/addAddress';
import getCommands from './commands';

const bot = new Bot<MyContext>(BOT_TOKEN);

// Services
const botService = new BotService(bot);

// Middleware
bot.use(sessionMiddleware);
bot.use(conversations());
bot.use(menuMiddleware.middleware());

// Register Conversations
bot.use(createConversation(addAddressConversation));



// Define Commands
const commands = getCommands(botService); // Invoke getCommands with botService to get the commands array

// Register Commands with Error Handling
commands.forEach(cmd => {
  bot.command(cmd.name, async (ctx) => {
    try {
      await cmd.handler(ctx);
    } catch (err) {
      console.error(`Error while handling command '${cmd.name}':`, err);
      ctx.reply('An unexpected error occurred. Please try again later.');
    }
  });
});

// MessageQueueReceiver
const receiver = new BotMessageQueueReceiver(bot, botService);

// Start bot
bot.start().then(() => {
  console.log('Telegram bot is running!');
});

// Graceful Shutdown
process.once('SIGINT', async () => {
  await receiver.close();
  bot.stop();
});
process.once('SIGTERM', async () => {
  await receiver.close();
  bot.stop();
});
