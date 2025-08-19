import { Menu } from '@grammyjs/menu';
import { MyContext } from '../sessions/session'; // Adjust the import path as needed
import { settingsMenu, helpMenu } from './submenus';

const mainMenu = new Menu<MyContext>('main-menu')

// Use .text() for actions that don't open a submenu
  .text('Add Addresses', async (ctx) => {
    await ctx.conversation.enter('add-address-conversation');
  })
  .text('Delete Addresses', (ctx) => ctx.reply('Navigating to Delete Addresses...'))
  .text('Show Addresses', (ctx) => ctx.reply('Navigating to Show Addresses...'))

// Use .submenu() for items that open a submenu
  .submenu('Manage', 'manage-menu', new Menu<MyContext>('manage-menu')
    .text('Option 1', (ctx) => ctx.reply('Manage Option 1'))
    .text('Option 2', (ctx) => ctx.reply('Manage Option 2'))
    .row()
    .text('Back', (ctx) => ctx.menu.back())
  )
  .submenu('Settings', 'settings-menu', settingsMenu) // Corrected
  .submenu('Help', 'help-menu', helpMenu)         
  .row() // Add a new row in the menu
  .text('Back', (ctx) => ctx.menu.back());

export const menuMiddleware = mainMenu;
export default mainMenu;
