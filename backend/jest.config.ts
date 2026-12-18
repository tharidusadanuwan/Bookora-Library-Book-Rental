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

export const unitConfig: Config = {
  preset: "ts-jest",
  testEnvironment: "node",
  // Default: database-free unit tests only. Never touches bookora_db.
  roots: ["<rootDir>/tests/unit"],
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
};

export default unitConfig;
