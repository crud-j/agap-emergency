import type { Config } from 'jest';

const config: Config = {
  // 'ts' first: shared/src still holds stale compiled .js twins of some .ts files,
  // and resolving those would hide newer enums/exports from the tests.
  moduleFileExtensions: ['ts', 'js', 'json'],
  rootDir: '..',
  testMatch: ['**/test/**/*.spec.ts'],
  // isolatedModules = per-file transpile (no cross-file type-checking). Types are
  // enforced by `pnpm typecheck`/`build`; here it cuts suite time from minutes to
  // seconds and silences ts-jest's hybrid-module (Node16/Next) warning.
  transform: { '^.+\\.(t|j)s$': ['ts-jest', { isolatedModules: true }] },
  collectCoverageFrom: ['src/**/*.(t|j)s'],
  coverageDirectory: '../coverage',
  testEnvironment: 'node',
  // 30 s per test: bcrypt, Tesseract OCR, Sharp image encoding, and NestJS module
  // bootstrap all take >5 s under parallel load. The default 5 s causes false failures.
  testTimeout: 30000,
  moduleNameMapper: {
    '^@agap/shared$': '<rootDir>/../shared/src/index.ts',
    '^@agap/shared/(.*)$': '<rootDir>/../shared/src/$1',
  },
};

export default config;
