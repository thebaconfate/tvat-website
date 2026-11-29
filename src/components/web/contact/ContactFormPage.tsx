import styles from "./ContactFormPage.module.css";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { contactFormLimits, contactFormSchema } from "@/lib/domain/contact";
import { Button } from "@/components/shared/Button";
import { useState } from "react";
import Field from "@/components/shared/Field";
import { firstError } from "@/components/shared/firstError";
import Input from "@/components/shared/Input";
import Textarea from "@/components/shared/Textarea";
import { API_ROUTES } from "@/lib/routes";

type FormState = "edit" | "success" | "error";

export default function ContactFormPage() {
  const [formState, setFormState] = useState<FormState>("edit");
  const form = useForm({
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
    // Validate on submit; after a submit, re-check on every change, so a
    // field's error goes away once it's fixed.
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: contactFormSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const response = await fetch(API_ROUTES.CONTACT.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(value),
        });
        setFormState(response.ok ? "success" : "error");
      } catch (e) {
        setFormState("error");
      }
    },
  });

  switch (formState) {
    case "success":
      return (
        <main className={styles.contentContainer}>
          <div className={styles.formContainer}>
            <h1 className={styles.title}>Bedankt!</h1>
            <p>Je bericht werd succesvol verzonden</p>
            <Button
              type="button"
              onClick={() => {
                form.reset();
                setFormState("edit");
              }}
            >
              Nog een bericht sturen
            </Button>
          </div>
        </main>
      );
    case "error":
      return (
        <main className={styles.contentContainer}>
          <div className={styles.formContainer}>
            <h1 className={styles.title}>Fout</h1>
            <p>Er ging iets mis. Probeer later opnieuw.</p>
            <Button onClick={() => setFormState("edit")}>
              Opnieuw proberen
            </Button>
          </div>
        </main>
      );
    case "edit":
    default:
      return (
        <main className={styles.contentContainer}>
          <form
            className={styles.formContainer}
            method="POST"
            onSubmit={(e) => {
              e.preventDefault();
              e.stopPropagation();
              form.handleSubmit();
            }}
          >
            <h1 className={styles.title}>Contact</h1>
            <form.Field name="name">
              {(field) => (
                <Field
                  label="Naam"
                  className={styles.inlineField}
                  error={firstError(field.state.meta.errors)}
                >
                  <Input
                    id={field.name}
                    type="text"
                    maxLength={contactFormLimits.name}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                    placeholder="Jane Doe"
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="email">
              {(field) => (
                <Field
                  label="E-mail"
                  className={styles.inlineField}
                  error={firstError(field.state.meta.errors)}
                >
                  <Input
                    id={field.name}
                    type="email"
                    maxLength={contactFormLimits.email}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                    placeholder="example@mail.com"
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="subject">
              {(field) => (
                <Field
                  label="Onderwerp"
                  className={styles.inlineField}
                  error={firstError(field.state.meta.errors)}
                >
                  <Input
                    id={field.name}
                    type="text"
                    maxLength={contactFormLimits.subject}
                    className={styles.input}
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                    required
                    placeholder="Onderwerp"
                  />
                </Field>
              )}
            </form.Field>
            <form.Field name="message">
              {(field) => (
                <Field
                  label="Bericht"
                  error={firstError(field.state.meta.errors)}
                >
                  <Textarea
                    id="message"
                    name="message"
                    className={styles.textarea}
                    rows={5}
                    maxLength={contactFormLimits.message}
                    required
                    value={field.state.value}
                    onChange={(e) => field.handleChange(e.target.value)}
                  ></Textarea>
                </Field>
              )}
            </form.Field>
            <Button>Opsturen</Button>
          </form>
        </main>
      );
  }
}
