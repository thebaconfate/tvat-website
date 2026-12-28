import type { KrambambouliOrderFormData } from "@/lib/domain/krambambouli";
import { database } from "@/lib/infrastructure/database";

export async function idOf(
  table: "products" | "krambambouli_pickup_locations",
  name: string,
): Promise<number> {
  const { rows } = await database.query<{ id: number }>(
    `SELECT id FROM ${table} WHERE name LIKE $1`,
    [`${name}%`],
  );
  return rows[0].id;
}

const customer = {
  firstName: "Jan",
  lastName: "Janssens",
  email: "jan@example.com",
};

/** One Classic (1500) and two Minus (800 each): 3100 cents. */
async function cart() {
  return [
    { productId: await idOf("products", "Krambambouli Classic"), amount: 1 },
    { productId: await idOf("products", "Krambambouli Minus"), amount: 2 },
  ];
}

export async function pickupOrder(
  changes: Partial<typeof customer> & { id?: string } = {},
): Promise<KrambambouliOrderFormData> {
  return {
    ...customer,
    cart: await cart(),
    deliveryOption: "pickup",
    pickupLocationId: await idOf(
      "krambambouli_pickup_locations",
      "Krambambouli Cantus",
    ),
    ...changes,
  };
}

export async function deliveryOrder(
  postalCode: string,
): Promise<KrambambouliOrderFormData> {
  return {
    ...customer,
    cart: await cart(),
    deliveryOption: "delivery",
    streetName: "Pleinlaan",
    houseNumber: "2",
    bus: "",
    postalCode,
    city: "Elsene",
  };
}
