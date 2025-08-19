import { Context, session, SessionFlavor } from 'grammy';
import { MenuFlavor } from '@grammyjs/menu';
import { ConversationFlavor } from '@grammyjs/conversations';

/**
 * Defines the session data structure.
 */
interface SessionData {
  // Define your session properties here
  // Example:
  addresses: Array<{ name: string; address: string }>;
}

/**
 * Defines the conversation state structure.
 */
interface ConversationState {
  // Define properties related to conversation state here
  // For example:
  // currentStep: number;
}
/**
 * Extends the default Context with session, menu, and conversation capabilities.
 */

export type MyContext = Context & 
            SessionFlavor<SessionData> & 
            MenuFlavor &
            ConversationFlavor;

/**
 * Session middleware.
 */
export const sessionMiddleware = session<SessionData, MyContext>({
  initial: () => ({
    // Initialize session properties here
    // Example:
     addresses: [],
  })});
