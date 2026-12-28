import {
  getAuthToken,
  hashPassword,
  verifyPassword,
} from "@/lib/services/auth";
import {
  capitalize,
  formatCurrency,
  fromDateInput,
  fromYesNo,
  HttpError,
  httpErrorMessage,
  toDateInput,
  toNumber,
  toYesNo,
} from "@/lib/utils";
import { describe, expect, test } from "vitest";

describe("filter inputs", () => {
  test('a yes/no select tells "Nee" apart from no choice', () => {
    expect(fromYesNo("Ja")).toBe(true);
    expect(fromYesNo("Nee")).toBe(false);
    expect(fromYesNo("")).toBeUndefined();
    for (const value of [true, false, undefined])
      expect(fromYesNo(toYesNo(value))).toBe(value);
  });

  test("a date survives the round trip through a date input", () => {
    expect(toDateInput(fromDateInput("2026-12-18"))).toBe("2026-12-18");
    expect(fromDateInput("")).toBeUndefined();
    expect(toDateInput(undefined)).toBe("");
  });

  test("a number input keeps 0 and drops anything that isn't a number", () => {
    expect(toNumber("0")).toBe(0);
    expect(toNumber("")).toBeUndefined();
    expect(toNumber("abc")).toBeUndefined();
  });
});

test("formats an amount in euros the Belgian way", () => {
  // Intl puts a no-break space between the sign and the amount
  expect(formatCurrency(1234.5).replace(/\s/g, " ")).toBe("€ 1.234,50");
});

test("capitalizes the first letter only", () => {
  expect(capitalize("één vat")).toBe("Één vat");
  expect(capitalize("")).toBe("");
});

test("picks the message that belongs to a failed request", () => {
  const error = (status: number) => new HttpError("GET", "/api", status);
  expect(httpErrorMessage(error(409), "Mislukt", { 409: "Bestaat al" })).toBe(
    "Bestaat al",
  );
  expect(httpErrorMessage(error(401), "Mislukt")).toMatch(/Sessie verlopen/);
  expect(httpErrorMessage(error(500), "Mislukt")).toBe("Mislukt");
  expect(httpErrorMessage(new Error("x"), "Mislukt")).toBe("Mislukt");
});

test("finds the Authorization cookie, also when its value contains =", () => {
  const token = (cookie: string) => getAuthToken(new Headers({ cookie }));
  expect(token("a=1; Authorization=abc==; b=2")).toBe("abc==");
  expect(token("a=1")).toBeUndefined();
  expect(getAuthToken(new Headers())).toBeUndefined();
});

test("a password only matches its own hash", async () => {
  const hash = await hashPassword("Wachtwoord1!");
  expect(hash).not.toContain("Wachtwoord1!");
  expect(await verifyPassword("Wachtwoord1!", hash)).toBe(true);
  expect(await verifyPassword("wachtwoord1!", hash)).toBe(false);
});
