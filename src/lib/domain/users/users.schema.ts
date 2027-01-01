import z from "zod/v4";
import { roleSchema } from "./role.schema";

export const userSchema = z.object({
  id: z.int().nonnegative(),
  email: z.email(),
  firstName: z.string(),
  lastName: z.string().nullish(),
  role: roleSchema,
});

export const passwordSchema = z
  .string()
  .min(8, "Gebruik minstens 8 tekens")
  .regex(/[a-z]/, "Voeg een kleine letter toe")
  .regex(/[A-Z]/, "Voeg een hoofdletter toe")
  .regex(/[0-9]/, "Voeg een cijfer toe")
  .regex(/[^A-Za-z0-9]/, "Voeg een speciaal teken toe");

export const newUserSchema = userSchema
  .omit({ id: true })
  .extend({ password: passwordSchema });
