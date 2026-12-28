import { database } from "@/lib/infrastructure/database";
import { authService } from "@/lib/services/auth";
import { onRequest } from "@/middleware";
import { POST as login } from "@/pages/api/auth/login";
import { POST as resetPassword } from "@/pages/api/auth/reset-password";
import { POST as bootstrap } from "@/pages/api/auth/station";
import { createHash } from "node:crypto";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { apiContext } from "../support/api";

const root = {
  email: "root@example.com",
  password: "Wachtwoord1!",
  firstName: "Root",
  lastName: "Gebruiker",
};

const createRoot = (body: unknown = root, token = "test-bootstrap-token") =>
  bootstrap(
    apiContext("/api/auth/station", {
      method: "POST",
      headers: { "x-bootstrap-token": token },
      body,
    }),
  );

const tryLogin = async (password: string, email = root.email) => {
  const context = apiContext("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
  return { response: await login(context), context };
};

describe("creating the first user", () => {
  test("works once, and stores a hash instead of the password", async () => {
    const response = await createRoot();
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({
      id: expect.any(Number),
      email: root.email,
      firstName: "Root",
      lastName: "Gebruiker",
      role: "root",
    });
    const { rows } = await database.query("SELECT password FROM users");
    expect(rows).toEqual([{ password: expect.stringMatching(/^\$2b\$/) }]);

    expect(
      (await createRoot({ ...root, email: "second@example.com" })).status,
    ).toBe(409);
  });

  test("needs the right token", async () => {
    expect((await createRoot(root, "wrong")).status).toBe(403);
    vi.stubEnv("BOOTSTRAP_TOKEN", "");
    expect((await createRoot(root, "")).status).toBe(403);
    expect((await database.query("SELECT 1 FROM users")).rowCount).toBe(0);
  });
});

describe("logging in", () => {
  beforeEach(async () => void (await createRoot()));

  test("gives a cookie that the middleware accepts", async () => {
    const { response, context } = await tryLogin(root.password);
    expect(response.status).toBe(200);
    expect(context.cookies.set).toHaveBeenCalledWith(
      "Authorization",
      expect.any(String),
      expect.objectContaining({
        httpOnly: true,
        secure: true,
        sameSite: "strict",
      }),
    );

    const page = apiContext("/app", {
      cookies: { Authorization: context.cookies.get("Authorization")!.value },
    });
    const next = vi.fn(async () => new Response());
    await onRequest(page, next);
    expect(next).toHaveBeenCalledOnce();
    expect(page.locals.user).toEqual({ id: expect.any(Number), role: "root" });
  });

  test("gives the same answer to a wrong password and an unknown email", async () => {
    const wrong = await tryLogin("Verkeerd1!");
    const unknown = await tryLogin(root.password, "nobody@example.com");
    for (const { response, context } of [wrong, unknown]) {
      expect(response.status).toBe(401);
      expect(context.cookies.set).not.toHaveBeenCalled();
    }
    expect(await wrong.response.text()).toBe(await unknown.response.text());
  });
});

describe("resetting a password", () => {
  const NEW_PASSWORD = "NieuwWachtwoord1!";

  // The token as it's in the emailed link; the database holds its hash.
  async function addToken(token: string, validFor: string) {
    await database.query(
      `INSERT INTO password_recovery_tokens (user_id, token_hash, expires_at)
       SELECT id, $1, NOW() + $2::interval FROM users`,
      [createHash("sha256").update(token).digest("base64url"), validFor],
    );
  }
  const reset = (token: string, password = NEW_PASSWORD) =>
    resetPassword(
      apiContext("/api/auth/reset-password", {
        method: "POST",
        body: { token, password },
      }),
    );

  beforeEach(async () => void (await createRoot()));

  test("replaces the password, and the link works once", async () => {
    await addToken("token", "10 minutes");
    expect((await reset("token")).status).toBe(200);
    expect((await tryLogin(NEW_PASSWORD)).response.status).toBe(200);
    expect((await tryLogin(root.password)).response.status).toBe(401);
    expect((await reset("token", "NogEenAnder1!")).status).toBe(400);
  });

  test("refuses an expired or unknown token, and a weak password", async () => {
    await addToken("expired", "-1 minute");
    await addToken("token", "10 minutes");
    expect((await reset("expired")).status).toBe(400);
    expect((await reset("unknown")).status).toBe(400);
    expect((await reset("token", "zwak")).status).toBe(422);
    expect((await tryLogin(root.password)).response.status).toBe(200);
  });

  test("an unknown email gets no token", async () => {
    await authService.forgotPassword(
      "nobody@example.com",
      "https://example.com",
    );
    expect(
      (await database.query("SELECT 1 FROM password_recovery_tokens")).rowCount,
    ).toBe(0);
  });
});
