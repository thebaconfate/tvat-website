import type { APIContext } from "astro";
import { vi } from "vitest";

type RequestOptions = {
  method?: string;
  /** Sent as JSON; a string is sent as is. */
  body?: unknown;
  headers?: Record<string, string>;
  params?: Record<string, string>;
  cookies?: Record<string, string>;
  /** The logged-in user, as the middleware would set it. */
  user?: { id: number; role: string };
};

/** What Astro passes to an API route or the middleware, as far as this site uses it. */
export function apiContext(path: string, options: RequestOptions = {}) {
  const { method = "GET", body, headers, params = {}, user } = options;
  const url = new URL(path, "http://localhost:4321");
  const jar = new Map(Object.entries(options.cookies ?? {}));
  return {
    url,
    params,
    locals: { user },
    request: new Request(url, {
      method,
      headers,
      body:
        body === undefined || typeof body === "string"
          ? body
          : JSON.stringify(body),
    }),
    cookies: {
      get: (name: string) =>
        jar.has(name) ? { value: jar.get(name) } : undefined,
      set: vi.fn((name: string, value: string) => void jar.set(name, value)),
      delete: vi.fn((name: string) => void jar.delete(name)),
    },
    redirect: (location: string) =>
      new Response(null, { status: 302, headers: { location } }),
  } as unknown as APIContext;
}
