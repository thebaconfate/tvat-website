import { database } from "@/lib/infrastructure/database";
import { krambambouliService } from "@/lib/services/krambambouli";
import { PATCH } from "@/pages/api/krambambouli/orders/[id]";
import { GET, POST } from "@/pages/api/krambambouli/orders/index";
import { describe, expect, test, vi } from "vitest";
import { apiContext } from "../support/api";
import { sendEmail } from "../support/mail";
import { deliveryOrder, pickupOrder } from "../support/orders";

const user = { id: 1, role: "root" };
const URL = "/api/krambambouli/orders";

const count = async (table: string) =>
  Number((await database.query(`SELECT count(*) FROM ${table}`)).rows[0].count);

const create = async (order: Awaited<ReturnType<typeof pickupOrder>>) =>
  (await krambambouliService.createOrder(order)).order;

describe("the price of an order", () => {
  test("comes from the database, and picking it up is free", async () => {
    const order = await create(await pickupOrder());
    expect(order).toMatchObject({
      deliveryFee: 0,
      totalOwed: 3100,
      paid: false,
      received: false,
    });
    expect(
      order.orders.map((o) => [o.productName, o.amount, o.price]).sort(),
    ).toEqual([
      ["Krambambouli Classic", 1, 1500],
      ["Krambambouli Minus", 2, 800],
    ]);
  });

  test.each([
    ["1050", 500],
    ["3000", 700],
    ["9000", 1000],
  ])("includes the cheapest delivery fee for %s", async (postalCode, fee) => {
    const order = await create(await deliveryOrder(postalCode));
    expect(order).toMatchObject({
      deliveryFee: fee,
      totalOwed: 3100 + fee,
      postalCode,
    });
  });
});

test("a customer is recognised by email, and each order keeps its own name", async () => {
  await create(await pickupOrder({ firstName: "Jan" }));
  await create(
    await pickupOrder({ firstName: "Piet", email: "JAN@example.com" }),
  );
  expect(await count("customers")).toBe(1);
  const { content } = await krambambouliService.getOrders();
  expect(content.map((o) => o.firstName).sort()).toEqual(["Jan", "Piet"]);
});

test("nothing is stored when a part of the order fails", async () => {
  const order = await pickupOrder();
  await expect(
    create({ ...order, pickupLocationId: 999_999 } as typeof order),
  ).rejects.toThrow();
  expect(await count("krambambouli_orders")).toBe(0);
  expect(await count("customers")).toBe(0);
});

describe("POST", () => {
  const post = (body: unknown) =>
    POST(apiContext(URL, { method: "POST", body }));

  test("stores the order and mails a confirmation", async () => {
    const response = await post(await pickupOrder());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({
      totalOwed: 3100,
      emailSent: true,
    });
    expect(sendEmail).toHaveBeenCalledOnce();
    expect(sendEmail.mock.calls[0][0]).toMatchObject({ to: "jan@example.com" });
  });

  test("ignores a price sent by the browser", async () => {
    const response = await post({
      ...(await pickupOrder()),
      totalOwed: 1,
      price: 1,
    });
    expect(await response.json()).toMatchObject({ totalOwed: 3100 });
  });

  test("returns the existing order when it's submitted twice, without a second mail", async () => {
    const order = await pickupOrder({ id: crypto.randomUUID() });
    const first = await (await post(order)).json();
    const again = await post(order);
    expect(again.status).toBe(200);
    expect(await again.json()).toMatchObject({
      orderNumber: first.orderNumber,
    });
    expect(await count("krambambouli_orders")).toBe(1);
    expect(sendEmail).toHaveBeenCalledOnce();
  });

  test("stores one order when it's submitted twice at the same time", async () => {
    const order = await pickupOrder({ id: crypto.randomUUID() });
    const responses = await Promise.all([post(order), post(order)]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 201]);
    expect(await count("krambambouli_orders")).toBe(1);
  });

  test("doesn't show an order to someone else with the same id", async () => {
    const id = crypto.randomUUID();
    await post(await pickupOrder({ id }));
    const response = await post(
      await pickupOrder({ id, email: "piet@example.com" }),
    );
    expect(response.status).toBe(409);
    expect(await response.text()).toBe("");
  });

  test("keeps the order when the mail fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sendEmail.mockResolvedValue({ data: null, error: { message: "down" } });
    const response = await post(await pickupOrder());
    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ emailSent: false });
    expect(await count("krambambouli_orders")).toBe(1);
  });

  test.each(["not json", { cart: [] }])("answers 400 to %o", async (body) => {
    expect((await post(body)).status).toBe(400);
  });
});

describe("GET", () => {
  const list = async (query = "") => {
    const response = await GET(apiContext(`${URL}?${query}`, { user }));
    expect(response.status).toBe(200);
    return response.json();
  };
  const names = async (query: string) =>
    (await list(query)).content
      .map((o: { firstName: string }) => o.firstName)
      .sort();

  test("needs a login, also when the middleware is skipped", async () => {
    expect((await GET(apiContext(URL))).status).toBe(401);
  });

  test("filters on payment and pickup, in both directions", async () => {
    const paid = await create(await pickupOrder({ firstName: "Betaald" }));
    await create(await pickupOrder({ firstName: "Open" }));
    await krambambouliService.patchOrder(paid.id, {
      paid: true,
      received: true,
    });
    expect(await names("paid=true")).toEqual(["Betaald"]);
    expect(await names("paid=false")).toEqual(["Open"]);
    expect(await names("received=false")).toEqual(["Open"]);
    expect(await names("")).toEqual(["Betaald", "Open"]);
  });

  test("filters on name, order number and price", async () => {
    const jan = await create(await pickupOrder());
    await create({ ...(await deliveryOrder("1050")), firstName: "Piet" });
    expect(await names("name=jan janssens")).toEqual(["Jan"]);
    expect(await names(`orderNumber=${jan.orderNumber}`)).toEqual(["Jan"]);
    expect(await names("price=3600")).toEqual(["Piet"]);
    expect(await names("name=%25' OR 1=1 --")).toEqual([]);
  });

  test("includes the whole last day of a date filter", async () => {
    const { id } = await create(await pickupOrder());
    await database.query(
      "UPDATE krambambouli_orders SET created_at = $2 WHERE id = $1",
      [id, "2026-11-20T23:30:00Z"],
    );
    expect(await names("fromDate=2026-11-20&toDate=2026-11-20")).toEqual([
      "Jan",
    ]);
    expect(await names("toDate=2026-11-19")).toEqual([]);
    expect(await names("fromDate=2026-11-21")).toEqual([]);
  });

  test("splits the list into pages", async () => {
    for (const firstName of ["A", "B", "C"])
      await create(await pickupOrder({ firstName }));
    const pages = [await list("pageSize=2"), await list("pageSize=2&page=2")];
    expect(pages.map((p) => p.content.length)).toEqual([2, 1]);
    expect(pages[0].page).toMatchObject({ totalElements: 3, totalPages: 2 });
    expect(
      new Set(pages.flatMap((p) => p.content.map((o: { id: string }) => o.id)))
        .size,
    ).toBe(3);
  });

  test("answers 400 to an invalid filter", async () => {
    expect((await GET(apiContext(`${URL}?paid=maybe`, { user }))).status).toBe(
      400,
    );
  });
});

describe("PATCH", () => {
  const patch = (id: string, body: unknown) =>
    PATCH(
      apiContext(`${URL}/${id}`, {
        method: "PATCH",
        params: { id },
        body,
        user,
      }),
    );

  test("changes only the given field of only this order", async () => {
    const order = await create(await pickupOrder());
    const other = await create(await pickupOrder());
    const response = await patch(order.id, { paid: true });
    expect(await response.json()).toMatchObject({
      id: order.id,
      paid: true,
      received: false,
    });
    const { rows } = await database.query(
      "SELECT id FROM krambambouli_orders WHERE NOT paid",
    );
    expect(rows).toEqual([{ id: other.id }]);
  });

  test("answers 404 to an unknown order and 400 to an invalid change", async () => {
    const { id } = await create(await pickupOrder());
    expect((await patch(crypto.randomUUID(), { paid: true })).status).toBe(404);
    expect((await patch("1", { paid: true })).status).toBe(404);
    expect((await patch(id, { totalOwed: 0 })).status).toBe(400);
  });
});
