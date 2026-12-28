/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";
import { testEnv } from "./tests/support/env.ts";

const env = testEnv();

// getViteConfig gives the tests the same aliases and plugins as the site.
export default getViteConfig({
  test: {
    // Undo spies and stubs after each test.
    restoreMocks: true,
    unstubGlobals: true,
    unstubEnvs: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.ts"],
          setupFiles: ["tests/support/mail.ts"],
          env,
        },
      },
      {
        extends: true,
        test: {
          name: "database",
          include: ["tests/database/**/*.test.ts"],
          setupFiles: [
            "tests/support/mail.ts",
            "tests/support/clean-database.ts",
          ],
          globalSetup: ["tests/support/create-database.ts"],
          // The files share one database, so they run one after the other.
          fileParallelism: false,
          env,
        },
      },
    ],
  },
});
