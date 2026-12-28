import { database } from "@/lib/infrastructure/database";
import { activityService } from "@/lib/services/activities";
import { GET } from "@/pages/api/activities/index";
import { POST } from "@/pages/api/activities/sync";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { apiContext } from "../support/api";

const EDITED = "2026-01-01T10:00:00.000Z";
const event = (id: string, changes: Record<string, unknown> = {}) => ({
  id,
  title: `Activiteit ${id}`,
  dateTime: "2035-07-01T20:00",
  place: "Brussel",
  url: null,
  updatedAt: EDITED,
  ...changes,
});

/** Makes the BSK calendar return these events. */
const bskReturns = (...events: unknown[]) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(events)),
  );

const stored = async () =>
  (await database.query("SELECT bsk_id, name FROM activities ORDER BY name"))
    .rows;

const addByHand = (
  name: string,
  occursAt: string,
  bskId: string | null = null,
) =>
  database.query(
    "INSERT INTO activities (name, occurs_at, bsk_id) VALUES ($1, $2, $3)",
    [name, occursAt, bskId],
  );

beforeEach(() => void vi.spyOn(console, "error").mockImplementation(() => {}));

describe("syncing with the BSK", () => {
  test("stores new activities, reading their times as Brussels time", async () => {
    bskReturns(
      event("summer"),
      event("winter", { dateTime: "2035-12-01T20:00" }),
    );
    expect(await activityService.sync()).toEqual({
      fetched: 2,
      changed: 2,
      removed: 0,
    });
    const { rows } = await database.query(
      "SELECT bsk_id, occurs_at FROM activities ORDER BY occurs_at",
    );
    expect(rows).toEqual([
      { bsk_id: "summer", occurs_at: new Date("2035-07-01T18:00:00Z") },
      { bsk_id: "winter", occurs_at: new Date("2035-12-01T19:00:00Z") },
    ]);
  });

  test("changes nothing the second time", async () => {
    bskReturns(event("a"));
    await activityService.sync();
    expect(await activityService.sync()).toEqual({
      fetched: 1,
      changed: 0,
      removed: 0,
    });
  });

  test("lets the latest edit win", async () => {
    bskReturns(event("a"), event("b"));
    await activityService.sync();
    await database.query(
      "UPDATE activities SET name = 'Met de hand', updated_at = '2026-01-03' WHERE bsk_id = 'a'",
    );
    bskReturns(
      event("a", { title: "Ouder", updatedAt: "2026-01-02T00:00:00.000Z" }),
      event("b", { title: "Nieuwer", updatedAt: "2026-01-02T00:00:00.000Z" }),
    );
    await activityService.sync();
    expect(await stored()).toEqual([
      { bsk_id: "a", name: "Met de hand" },
      { bsk_id: "b", name: "Nieuwer" },
    ]);
  });

  test("only removes upcoming activities that the BSK dropped", async () => {
    await addByHand("Geschrapt", "2035-01-01", "dropped");
    await addByHand("Van onszelf", "2035-01-01");
    await addByHand("Voorbij", "2020-01-01", "past");
    bskReturns(event("a"));
    expect(await activityService.sync()).toMatchObject({ removed: 1 });
    expect((await stored()).map((a) => a.name)).toEqual([
      "Activiteit a",
      "Van onszelf",
      "Voorbij",
    ]);
  });

  test("keeps everything when the BSK returns nothing", async () => {
    await addByHand("Blijft", "2035-01-01", "a");
    bskReturns();
    await expect(activityService.sync()).rejects.toThrow();
    expect(await stored()).toHaveLength(1);
  });
});

describe("POST /api/activities/sync", () => {
  const post = (headers: Record<string, string> = {}) =>
    POST(apiContext("/api/activities/sync", { method: "POST", headers }));

  test("needs the token", async () => {
    bskReturns(event("a"));
    expect((await post()).status).toBe(401);
    expect((await post({ "x-sync-token": "wrong" })).status).toBe(401);
    expect(await stored()).toEqual([]);
    expect((await post({ "x-sync-token": "test-sync-token" })).status).toBe(
      200,
    );
    expect(await stored()).toHaveLength(1);
  });

  test("is off when no token is set", async () => {
    vi.stubEnv("SYNC_TOKEN", "");
    expect((await post({ "x-sync-token": "" })).status).toBe(403);
  });

  test("answers 502 when the BSK is down", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(null, { status: 500 })),
    );
    expect((await post({ "x-sync-token": "test-sync-token" })).status).toBe(
      502,
    );
  });
});

test("GET /api/activities filters and sorts by date", async () => {
  await addByHand("Cantus laat", "2035-03-01T20:00:00Z");
  await addByHand("Cantus vroeg", "2035-01-01T20:00:00Z");
  await addByHand("Quiz", "2035-02-01T20:00:00Z");
  const names = async (query: string) => {
    const response = await GET(apiContext(`/api/activities?${query}`));
    return (await response.json()).content.map((a: { name: string }) => a.name);
  };
  expect(await names("")).toEqual(["Cantus vroeg", "Quiz", "Cantus laat"]);
  expect(await names("name=cantus")).toEqual(["Cantus vroeg", "Cantus laat"]);
  expect(await names("fromDate=2035-02-01&toDate=2035-02-01")).toEqual([
    "Quiz",
  ]);
  expect((await GET(apiContext("/api/activities?pageSize=1000"))).status).toBe(
    400,
  );
});
