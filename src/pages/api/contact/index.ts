import { contactFormSchema } from "@/lib/domain/contact";
import type { APIContext } from "astro";
import z4 from "zod/v4";
import { config } from "@/lib/config";
import { resend } from "@/lib/services/mail/mail.service";

/*
 * NOTE: Perhaps add some rate limiting to protect your resend api
 */

// The message is plain text: show it as typed, never as HTML.
function escapeHtml(text: string) {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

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
    const html = `
        <h2>Contact form submission</h2>
        <p><strong>Name:</strong> ${escapeHtml(form.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(form.email)}</p>
        <p><strong>Subject:</strong> ${escapeHtml(form.subject)}</p>
        <p><strong>Message:</strong></p>
        <p>${escapeHtml(form.message).replace(/\r?\n/g, "<br>")}</p>
        <hr>
        <p><em>Sent from website contact form</em></p>
        `;
    // Headers get the validated values as they are (plain text, single line). The sender
    // name is fixed, so a submitter can't pose as someone else in the board's inbox.
    const { error } = await resend.emails.send({
      from: `Contactformulier <contact-form@${config.resend.domain}>`,
      to: config.email,
      subject: form.subject,
      html,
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
