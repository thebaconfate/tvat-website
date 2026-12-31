import { useState } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { Mail } from "lucide-react";
import z4 from "zod/v4";
import styles from "@/components/web/shared/AuthForm.module.css";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { firstError } from "@/components/ui/firstError";
import Input from "@/components/ui/Input";
import AuthError from "@/components/web/shared/AuthError";
import { API_ROUTES, ROUTES } from "@/lib/routes";

type FormState = "edit" | "sent" | "error";

export default function ForgotPasswordForm() {
  const [formState, setFormState] = useState<FormState>("edit");
  const form = useForm({
    defaultValues: { email: "" },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z4.object({
        email: z4.email("Dit is geen geldig e-mailadres"),
      }),
    },
    onSubmit: async ({ value }) => {
      try {
        const response = await fetch(API_ROUTES.AUTH.FORGOT_PASSWORD.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(value),
        });
        // The server answers the same whether or not the address has an account.
        setFormState(response.ok ? "sent" : "error");
      } catch (e) {
        console.error(e);
        setFormState("error");
      }
    },
  });

  if (formState === "sent")
    return (
      <div className={styles.form} role="status">
        <div className={styles.statusIcon}>
          <Mail size={28} aria-hidden="true" />
        </div>
        <h2>Kijk in je mailbox</h2>
        <p>
          Hoort dit adres bij een account, dan krijg je binnen enkele minuten
          een link om een nieuw wachtwoord te kiezen. Niets gekregen? Kijk ook
          bij je spam.
        </p>
        <a href={ROUTES.LOGIN.url} className={styles.buttonLink}>
          Terug naar inloggen
        </a>
      </div>
    );

  return (
    <form
      method="POST"
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setFormState("edit");
        form.handleSubmit();
      }}
    >
      <h2>Wachtwoord vergeten</h2>
      <p>
        Geef je e-mailadres en we sturen je een link om een nieuw wachtwoord te
        kiezen.
      </p>
      {formState === "error" && (
        <AuthError>
          De link kon niet verstuurd worden. Probeer het straks opnieuw.
        </AuthError>
      )}
      <form.Field name="email">
        {(field) => (
          <Field
            label="E-mailadres"
            error={firstError(field.state.meta.errors)}
          >
            <Input
              type="email"
              id={field.name}
              name={field.name}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              placeholder="voornaam@tvat.be"
              autoComplete="email"
              required
            />
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button pending={isSubmitting} className={styles.submit}>
            Stuur me een link
          </Button>
        )}
      </form.Subscribe>
      <a href={ROUTES.LOGIN.url} className={styles.backLink}>
        Terug naar inloggen
      </a>
    </form>
  );
}
