import dotenv from "dotenv";
import { randomBytes } from "node:crypto";
import type { PoolConfig } from "pg";

dotenv.config({ quiet: true });

type ResendConfig = {
  apiKey: string;
  domain: string;
};

type PaymentConfig = {
  iban: string;
  bic: string;
  accountHolder: string;
};

type AuthConfig = {
  jwtSecret: string;
};

type Config = {
  database: PoolConfig;
  resend: ResendConfig;
  email: string;
  payment: PaymentConfig;
  auth: AuthConfig;
};

export function getEnv(
  key: string,
  defaultValue: string | undefined = undefined,
) {
  const value = process.env[key];
  if (value) return value;
  else if (!value && defaultValue) return defaultValue;
  else throw Error(`Missing env variable: ${key}`);
}

export const config: Config = {
  database: {
    host: getEnv("DB_HOST"),
    port: parseInt(getEnv("DB_PORT")),
    user: getEnv("DB_USER"),
    password: getEnv("DB_PASSWORD"),
    database: getEnv("DB_DATABASE"),
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 2_000,
  },
  resend: {
    apiKey: getEnv("RESEND_API_KEY"),
    domain: getEnv("DOMAIN"),
  },
  email: getEnv("VATMAIL"),
  payment: {
    iban: getEnv("IBAN"),
    bic: getEnv("BIC"),
    accountHolder: getEnv("ACCOUNTHOLDER"),
  },
  auth: {
    // Required in production. In development, a random one only logs you out on a restart.
    jwtSecret: getEnv(
      "JWT_SECRET",
      import.meta.env.DEV ? randomBytes(64).toString("hex") : undefined,
    ),
  },
};
