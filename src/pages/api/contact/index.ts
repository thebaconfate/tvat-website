import { contactFormSchema } from "@/lib/domain/contact";
import type { APIContext } from "astro";
import z4 from "zod/v4";
import { config } from "@/lib/config";
import { resend } from "@/lib/services/mail/mail.service";
import ContactFormEmail from "emails/ContactFormEmail";

/*
 * NOTE: Perhaps add some rate limiting to protect your resend api
 */

// Only the board gets an email. A confirmation to the address the submitter typed would
// let anyone send mail from our domain to any address, so the page confirms instead.
export async function POST({ request }: APIContext) {
  // A bad request is the client's mistake: answer 400, and don't log it as a server error.
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return new Response(JSON.stringify("The request body must be JSON"), {
      status: 400,
    });
  }
  const parsed = contactFormSchema.safeParse(data);
  if (!parsed.success) {
    // { errors, properties: { <field>: { errors } } }: the form shows these per field.
    return new Response(JSON.stringify(z4.treeifyError(parsed.error)), {
      status: 400,
    });
  }
  const form = parsed.data;

  try {
    // Headers get the validated values as they are (plain text, single line). The sender
    // name is fixed, so a submitter can't pose as someone else in the board's inbox. The
    // body is a React Email template, which escapes everything the submitter typed.
    const { error } = await resend.emails.send({
      from: `Contactformulier <contact-form@${config.resend.domain}>`,
      to: config.email,
      subject: form.subject,
      react: ContactFormEmail(form),
      replyTo: form.email,
    });
    if (!error) return new Response(null, { status: 200 });

    console.error(error);
    // Nothing would send a queued message yet (#112), so say it didn't go through: the
    // form keeps what they typed, and they can try again.
    const status = error.statusCode === 429 ? 503 : 500;
    return new Response(
      JSON.stringify("Something went wrong with the email server"),
      { status },
    );
  } catch (e) {
    console.error(e);
    return new Response(JSON.stringify("Something went wrong"), {
      status: 500,
    });
  }
}
