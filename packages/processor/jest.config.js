// jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>'],
  testMatch: [
    '**/__tests__/**/*.test.ts',                  // Matches tests in subdirectories
    '**/__tests__/*.test.ts',                      // Matches tests directly under __tests__
    '**/__tests__/**/*.integration.test.ts',      // Matches integration tests in subdirectories
    '**/__tests__/*.integration.test.ts'           // Matches integration tests directly under __tests__
  ],
  moduleDirectories: ['node_modules', 'src']
};