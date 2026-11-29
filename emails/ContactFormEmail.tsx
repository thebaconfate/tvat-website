import type { ContactFormType } from "@/lib/domain/contact";
import {
  Html,
  Head,
  Preview,
  Body,
  Container,
  Section,
  Heading,
  Text,
  Hr,
} from "react-email";

/**
 * The contact form submission, as the board receives it. Everything in it is what the
 * submitter typed: React escapes it, so it shows as plain text and never as HTML.
 */
export default function ContactFormEmail({
  name,
  email,
  subject,
  message,
}: ContactFormType) {
  const main = {
    backgroundColor: "#f6f9fc",
    padding: "40px 0",
    fontFamily:
      '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Ubuntu,sans-serif',
  } as const;

  const container = {
    backgroundColor: "#ffffff",
    border: "1px solid #f0f0f0",
    padding: "45px",
    maxWidth: "500px",
    margin: "0 auto",
    borderRadius: "8px",
  };

  const text = {
    fontSize: "16px",
    lineHeight: "26px",
    color: "#404040",
    margin: "4px 0",
  };

  // pre-wrap: the message keeps its line breaks and spaces exactly as typed.
  const messageText = {
    ...text,
    whiteSpace: "pre-wrap" as const,
    overflowWrap: "anywhere" as const,
    margin: "12px 0",
  };

  const mutedText = {
    fontSize: "14px",
    lineHeight: "22px",
    color: "#8c8c8c",
  };

  return (
    <Html lang="nl">
      <Head />
      <Preview>{subject}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section>
            <Heading style={{ ...text, fontSize: "1.25rem" }}>
              Bericht via het contactformulier
            </Heading>
            <Text style={text}>
              <b>Naam:</b> {name}
            </Text>
            <Text style={text}>
              <b>E-mail:</b> {email}
            </Text>
            <Text style={text}>
              <b>Onderwerp:</b> {subject}
            </Text>
            <Hr />
            <Text style={messageText}>{message}</Text>
            <Hr />
            <Text style={mutedText}>
              Verstuurd via het contactformulier op de website. Beantwoorden
              gaat naar {email}.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

ContactFormEmail.PreviewProps = {
  name: "Jan Janssens",
  email: "jan@example.com",
  subject: "Vraag over <de> cantus & krambambouli",
  message:
    'Dag bestuur,\n\nKan ik nog inschrijven voor de cantus?\n  - met een ingesprongen lijn\n<a href="https://example.com">dit blijft tekst</a>\n\nGroeten,\nJan',
} satisfies ContactFormType;
