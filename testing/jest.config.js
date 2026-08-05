'use strict';

module.exports = {
  rootDir: __dirname,
  testEnvironment: 'node',
  testMatch: ['<rootDir>/e2e/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/setup/jest.setup.js'],
  globalSetup: '<rootDir>/setup/globalSetup.js',
  testTimeout: 30000,
  verbose: true,
  reporters: [
    'default',
    ['jest-html-reporters', {
      publicPath: '<rootDir>/reports',
      filename: 'report.html',
      pageTitle: 'Inventory Store - E2E Test Report',
      expand: true,
    }],
  ],
};
