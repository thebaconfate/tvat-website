import { onRequest } from "@/middleware";
import jwt from "jsonwebtoken";
import { describe, expect, test, vi } from "vitest";
import { apiContext } from "../support/api";

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];

async function request(
  path: string,
  options: Parameters<typeof apiContext>[1] = {},
) {
  const context = apiContext(path, options);
  const next = vi.fn(async () => new Response("reached the route"));
  const response = (await onRequest(context, next)) as Response;
  return { response, context, reached: next.mock.calls.length > 0 };
}

/** Every method of every file in src/pages/api, as "METHOD /api/path". */
async function apiEndpoints(): Promise<string[]> {
  const files = import.meta.glob<Record<string, unknown>>(
    "/src/pages/api/**/*.ts",
  );
  const endpoints: string[] = [];
  for (const [file, load] of Object.entries(files)) {
    const route = await load();
    const path = file
      .replace("/src/pages", "")
      .replace(/(\/index)?\.ts$/, "")
      .replace(/\[\w+\]/g, "1");
    for (const method of METHODS)
      if (method in route) endpoints.push(`${method} ${path}`);
  }
  return endpoints;
}

describe("without a login", () => {
  // A new endpoint is protected until it's added to the middleware's list and to this one.
  test("only these API endpoints can be reached", async () => {
    const open: string[] = [];
    for (const endpoint of await apiEndpoints()) {
      const [method, path] = endpoint.split(" ");
      const { reached, response } = await request(path, { method });
      if (reached) open.push(endpoint);
      else expect(response.status, endpoint).toBe(401);
    }
    expect(open.sort()).toEqual([
      "GET /api/activities",
      "GET /api/auth/authenticate",
      "POST /api/activities/sync",
      "POST /api/auth/forgot-password",
      "POST /api/auth/login",
      "POST /api/auth/passage",
      "POST /api/auth/reset-password",
      "POST /api/auth/station",
      "POST /api/contact",
      "POST /api/krambambouli/order",
      "POST /api/krambambouli/orders",
    ]);
  });

  test.each([
    "/api/krambambouli/orders/",
    "/api//krambambouli/orders",
    "/API/Krambambouli/Orders",
    "/api/krambambouli/%6Frders",
    "/%61pi/krambambouli/orders",
  ])("the order list can't be reached as %s", async (path) => {
    expect((await request(path)).response.status).toBe(401);
  });

  test("a page in the admin section redirects", async () => {
    const { response, reached } = await request("/app/krambambouli/dashboard");
    expect(reached).toBe(false);
    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe("/401");
  });

  test.each(["/", "/krambambouli", "/application"])(
    "%s is public",
    async (path) => {
      expect((await request(path)).reached).toBe(true);
    },
  );
});

test("a token signed with another key is refused, and its cookie removed", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const token = jwt.sign({ sub: 1, role: "root" }, "another key");
  const { response, reached, context } = await request(
    "/api/krambambouli/orders",
    {
      cookies: { Authorization: token },
    },
  );
  expect(reached).toBe(false);
  expect(response.status).toBe(401);
  expect(context.cookies.delete).toHaveBeenCalledWith("Authorization", {
    path: "/",
  });
});
