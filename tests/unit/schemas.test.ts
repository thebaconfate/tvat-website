import { credentialsSchema } from "@/lib/domain/auth";
import { contactFormSchema } from "@/lib/domain/contact";
import {
  krambambouliOrderFormSchema,
  orderPatchSchema,
  orderQuerySchema,
} from "@/lib/domain/krambambouli";
import { passwordSchema } from "@/lib/domain/users";
import { describe, expect, test } from "vitest";

const accepts =
  (schema: { safeParse(v: unknown): { success: boolean } }) =>
  (value: unknown) =>
    schema.safeParse(value).success;

describe("order form", () => {
  const valid = accepts(krambambouliOrderFormSchema);
  const customer = {
    cart: [{ productId: 1, amount: 2 }],
    firstName: "Jan",
    lastName: "Janssens",
    email: "jan@example.com",
  };
  const pickup = { ...customer, deliveryOption: "pickup", pickupLocationId: 1 };
  const delivery = {
    ...customer,
    deliveryOption: "delivery",
    streetName: "Pleinlaan",
    houseNumber: "2",
    bus: "",
    postalCode: "1050",
    city: "Elsene",
  };

  test("accepts a pickup and a delivery", () => {
    expect(valid(pickup)).toBe(true);
    expect(valid(delivery)).toBe(true);
  });

  test("needs the fields of the chosen delivery option", () => {
    expect(valid({ ...pickup, pickupLocationId: undefined })).toBe(false);
    expect(valid({ ...delivery, streetName: undefined })).toBe(false);
    expect(valid({ ...pickup, deliveryOption: "drone" })).toBe(false);
  });

  test.each([
    ["empty", []],
    ["only zeroes", [{ productId: 1, amount: 0 }]],
    ["a negative amount", [{ productId: 1, amount: -1 }]],
    ["half a bottle", [{ productId: 1, amount: 0.5 }]],
  ])("rejects a cart that is/has %s", (_, cart) => {
    expect(valid({ ...pickup, cart })).toBe(false);
  });

  test("takes an optional uuid as id", () => {
    expect(valid({ ...pickup, id: crypto.randomUUID() })).toBe(true);
    expect(valid({ ...pickup, id: "1" })).toBe(false);
  });

  test("rejects an invalid email", () => {
    expect(valid({ ...pickup, email: "jan" })).toBe(false);
  });
});

describe("order list query", () => {
  test("defaults to the first page without filters", () => {
    expect(orderQuerySchema.parse({})).toEqual({ page: 1 });
  });

  test('reads "false" as false', () => {
    expect(orderQuerySchema.parse({ paid: "false", received: "true" })).toEqual(
      {
        page: 1,
        paid: false,
        received: true,
      },
    );
  });

  test.each([
    { page: "0" },
    { pageSize: "101" },
    { paid: "misschien" },
    { fromDate: "x" },
  ])("rejects %o", (query) => {
    expect(orderQuerySchema.safeParse(query).success).toBe(false);
  });
});

test("an order patch only takes paid and received, and at least one of them", () => {
  const valid = accepts(orderPatchSchema);
  expect(valid({ paid: true })).toBe(true);
  expect(valid({ paid: false, received: true })).toBe(true);
  expect(valid({})).toBe(false);
  expect(valid({ paid: true, totalOwed: 0 })).toBe(false);
  expect(valid({ paid: "true" })).toBe(false);
});

test("the contact form needs every field and a valid email", () => {
  const valid = accepts(contactFormSchema);
  const form = {
    name: "Jan",
    email: "jan@example.com",
    subject: "Hallo",
    message: "Dag",
  };
  expect(valid(form)).toBe(true);
  expect(valid({ ...form, email: "jan" })).toBe(false);
  for (const field of ["name", "subject", "message"])
    expect(valid({ ...form, [field]: "" }), field).toBe(false);
});

test.each([
  "Kort1!",
  "zonderhoofdletter1!",
  "ZONDERKLEINE1!",
  "ZonderCijfer!",
  "ZonderTeken1",
])("rejects the password %s", (password) => {
  expect(passwordSchema.safeParse(password).success).toBe(false);
  expect(
    credentialsSchema.safeParse({ email: "jan@example.com", password }).success,
  ).toBe(false);
});

test("accepts a strong password", () => {
  expect(passwordSchema.safeParse("Wachtwoord1!").success).toBe(true);
});
