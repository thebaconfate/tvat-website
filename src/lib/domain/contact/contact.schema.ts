import z4 from "zod/v4";

// The form uses these as maxLength too, so the browser and the server agree.
export const contactFormLimits = {
  name: 100,
  email: 254,
  subject: 100,
  message: 5000,
} as const;

// Name and subject end up in mail headers, where a line break doesn't belong. A text
// input can't contain one, so only a script sees this error.
const singleLine = (max: number) =>
  z4
    .string()
    .trim()
    .nonempty()
    .max(max)
    .regex(/^[^\r\n]*$/, { error: "Must be a single line" });

export const contactFormSchema = z4.object({
  name: singleLine(contactFormLimits.name),
  email: z4.email().max(contactFormLimits.email),
  subject: singleLine(contactFormLimits.subject),
  message: z4.string().trim().nonempty().max(contactFormLimits.message),
});
