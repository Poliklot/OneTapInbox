"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config = {
    preset: 'ts-jest',
    testEnvironment: 'node',
    testMatch: ['**/*.spec.ts', '**/*.e2e-spec.ts'],
    setupFilesAfterEnv: ['<rootDir>/test/local-setup.ts'],
    maxWorkers: 1,
    testTimeout: 120000,
};
exports.default = config;
