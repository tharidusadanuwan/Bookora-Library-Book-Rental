import type { Config } from "jest";

const sharedTransform = {
  "^.+\\.ts$": [
    "ts-jest",
    {
      tsconfig: "<rootDir>/tsconfig.test.json",
      useESM: true,
    },
  ],
};

export const integrationConfig: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  // Integration tests write to a SEPARATE test database only. Opt-in via
  // `npm run test:integration` — never run by default `npm test`.
  roots: ["<rootDir>/tests/integration"],
  moduleFileExtensions: ["ts", "js", "json"],
  transform: sharedTransform,
  extensionsToTreatAsEsm: [".ts"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  collectCoverageFrom: ["src/**/*.ts"],
  coverageDirectory: "coverage",
  verbose: true,
  testTimeout: 30000,
  // Fail-fast safeguard: refuse to run if the test DB is not explicitly and
  // separately configured. Never fall back to bookora_db.
  setupFiles: ["<rootDir>/tests/integration/setup.ts"],
};

export default integrationConfig;
