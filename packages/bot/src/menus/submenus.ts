import { Menu } from '@grammyjs/menu';
import { MyContext } from '../sessions/session'; // Adjust the import path as needed

export const settingsMenu = new Menu<MyContext>('settings-menu')
  .text('Option 1', (ctx) => ctx.reply('Settings Option 1'))
  .text('Option 2', (ctx) => ctx.reply('Settings Option 2'))
  .row()
  .text('Back', (ctx) => ctx.menu.back());

export const helpMenu = new Menu<MyContext>('help-menu')
  .text('General Info', (ctx) => ctx.reply('General information...'))
  .text('Tracking Info', (ctx) => ctx.reply('Tracking info...'))
  .row()
  .text('Back', (ctx) => ctx.menu.back());

// Export other submenus similarly if needed
