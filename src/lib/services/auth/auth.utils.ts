import bcrypt from "bcrypt";

/** How long a login lasts, for both the token and its cookie. */
export const SESSION_SECONDS = 12 * 60 * 60;

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 12;
  return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(
  password: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function getAuthToken(headers: Headers) {
  const authCookie = headers
    .get("cookie")
    ?.split(";")
    ?.find((cookie) => cookie.trim().startsWith("Authorization="));
  if (!authCookie) return undefined;
  const [_, ...values] = authCookie.split("=");
  return values.join("=");
}

export function setJwtCookie(token: string, headers: Headers = new Headers()) {
  headers.set(
    "Set-Cookie",
    `Authorization=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_SECONDS}`,
  );
  return headers;
}
