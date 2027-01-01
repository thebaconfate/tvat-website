import dotenv from "dotenv";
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

type Config = {
  siteUrl: string;
  database: PoolConfig;
  resend: ResendConfig;
  email: string;
  payment: PaymentConfig;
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
  siteUrl: getEnv("SITE_URL", "https://www.tvat.be"),
  database: {
    host: getEnv("DB_HOST"),
    port: parseInt(getEnv("DB_PORT")),
    user: getEnv("DB_USER"),
    password: getEnv("DB_PASSWORD"),
    database: getEnv("DB_DATABASE"),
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
};
