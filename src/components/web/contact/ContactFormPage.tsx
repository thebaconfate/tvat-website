import styles from "./ContactFormPage.module.css";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { contactFormSchema } from "@/lib/domain/contact";
import { Button } from "@/components/ui/Button";
import { CircleCheck } from "lucide-react";
import { useState } from "react";
import Field from "@/components/ui/Field";
import { firstError } from "@/components/ui/firstError";
import Input from "@/components/ui/Input";
import Textarea from "@/components/ui/Textarea";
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

  if (formState === "success")
    return (
      <div className={styles.success} role="status">
        <CircleCheck size={36} aria-hidden="true" />
        <h3>Bedankt!</h3>
        <p>Je bericht is verzonden.</p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            form.reset();
            setFormState("edit");
          }}
        >
          Nog een bericht sturen
        </Button>
      </div>
    );

  return (
    <form
      className={styles.form}
      method="POST"
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFormState("edit");
        form.handleSubmit();
      }}
    >
      <div className={styles.pair}>
        <form.Field name="name">
          {(field) => (
            <Field label="Naam" error={firstError(field.state.meta.errors)}>
              <Input
                id={field.name}
                type="text"
                autoComplete="name"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                required
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="email">
          {(field) => (
            <Field label="E-mail" error={firstError(field.state.meta.errors)}>
              <Input
                id={field.name}
                type="email"
                autoComplete="email"
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                required
              />
            </Field>
          )}
        </form.Field>
      </div>
      <form.Field name="subject">
        {(field) => (
          <Field label="Onderwerp" error={firstError(field.state.meta.errors)}>
            <Input
              id={field.name}
              type="text"
              maxLength={20}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              required
            />
          </Field>
        )}
      </form.Field>
      <form.Field name="message">
        {(field) => (
          <Field label="Bericht" error={firstError(field.state.meta.errors)}>
            <Textarea
              id="message"
              name="message"
              className={styles.textarea}
              rows={5}
              required
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
            ></Textarea>
          </Field>
        )}
      </form.Field>
      {formState === "error" && (
        <p className={styles.error} role="alert">
          Je bericht kon niet verzonden worden. Probeer het opnieuw, of mail ons
          op <a href="mailto:tvatinfo@gmail.com">tvatinfo@gmail.com</a>.
        </p>
      )}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button pending={isSubmitting}>Verstuur bericht</Button>
        )}
      </form.Subscribe>
    </form>
  );
}
