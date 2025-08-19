import { Conversation } from '@grammyjs/conversations';
import { MyContext } from '../sessions/session';

/**
 * Conversation to add a new wallet address.
 */
export async function addAddressConversation(conversation: Conversation<MyContext>, ctx: MyContext) {
  // Step 1: Ask for the wallet name
  await ctx.reply('Please enter a name for your new wallet:');

  // Wait for the user's reply
  const nameUpdate = await conversation.wait();
  const walletName = nameUpdate.message?.text?.trim();

  if (!walletName) {
    await ctx.reply('Invalid name. Please try adding the address again.');
    return;
  }

  // Step 2: Ask for the wallet address
  await ctx.reply(`Great! Now, please enter the address for "${walletName}":`);

  // Wait for the user's reply
  const addressUpdate = await conversation.wait();
  const walletAddress = addressUpdate.message?.text?.trim();

  if (!walletAddress || !isValidAddress(walletAddress)) {
    await ctx.reply('Invalid wallet address. Please ensure it is correct.');
    return;
  }

  // Save the wallet to the session
  ctx.session.addresses.push({
    name: walletName,
    address: walletAddress,
  });

  await ctx.reply(`Wallet "${walletName}" with address "${walletAddress}" has been added successfully!`);

  // Exit the conversation
  return;
}

/**
 * Simple address validation function.
 * Adjust the regex based on your wallet address format.
 */
function isValidAddress(address: string): boolean {
  // Example: Solana addresses are base58 strings of 32 bytes.
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  return base58Regex.test(address);
}
