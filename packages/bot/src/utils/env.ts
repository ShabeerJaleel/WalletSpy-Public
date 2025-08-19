// utils/env.ts
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

// Retrieve BOT_TOKEN from environment variables
const BOT_TOKEN_ENV = process.env.BOT_TOKEN;

// Validate BOT_TOKEN
if (!BOT_TOKEN_ENV) {
  throw new Error('BOT_TOKEN is not defined in the environment variables.');
}

// Type Assertion: Assert that BOT_TOKEN_ENV is a string
const BOT_TOKEN: string = BOT_TOKEN_ENV as string;

export { BOT_TOKEN };