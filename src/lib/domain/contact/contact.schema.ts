import z4 from "zod/v4";

// The form uses these as maxLength too, so the browser and the server agree.
export const contactFormLimits = {
  name: 100,
  email: 254,
  subject: 100,
  message: 5000,
} as const;

// Name and subject end up in mail headers, where line breaks and control characters don't
// belong. \p{Cc} covers every control character (\r, \n, \t, NUL, U+0085, ...); U+2028 and
// U+2029 are Unicode's own line and paragraph separators. A text input can't contain a
// line break, so only a script or a paste sees this error.
const singleLine = (max: number) =>
  z4
    .string()
    .trim()
    .nonempty()
    .max(max)
    .regex(/^[^\p{Cc}\u2028\u2029]*$/u, {
      error: "Must be a single line, without control characters",
    });

export const contactFormSchema = z4.object({
  name: singleLine(contactFormLimits.name),
  email: z4.email().max(contactFormLimits.email),
  subject: singleLine(contactFormLimits.subject),
  message: z4.string().trim().nonempty().max(contactFormLimits.message),
});
