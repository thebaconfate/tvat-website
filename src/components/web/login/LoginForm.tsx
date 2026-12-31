import { credentialsSchema } from "@/lib/domain/auth";
import styles from "@/components/web/shared/AuthForm.module.css";
import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import Input from "@/components/ui/Input";
import PasswordInput from "@/components/ui/PasswordInput";
import AuthError from "@/components/web/shared/AuthError";
import { API_ROUTES, APP_ROUTES, ROUTES } from "@/lib/routes";
import { navigate } from "astro:transitions/client";

const WRONG_CREDENTIALS =
  "Dit e-mailadres en wachtwoord horen niet bij elkaar. Probeer opnieuw.";
const LOGIN_FAILED =
  "Inloggen is niet gelukt door een probleem bij ons. Probeer het straks opnieuw.";

export default function LoginForm() {
  const [error, setError] = useState<string | undefined>();
  const form = useForm({
    defaultValues: {
      password: "",
      email: "",
    },
    onSubmit: async ({ value }) => {
      // No account can have an e-mail address or password the schema refuses.
      if (!credentialsSchema.safeParse(value).success) {
        setError(WRONG_CREDENTIALS);
        return;
      }
      try {
        const response = await fetch(API_ROUTES.AUTH.LOGIN.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(value),
        });
        if (response.ok) navigate(APP_ROUTES.APP.url);
        else
          setError(response.status === 401 ? WRONG_CREDENTIALS : LOGIN_FAILED);
      } catch (e) {
        console.error(e);
        setError(LOGIN_FAILED);
      }
    },
  });

  return (
    <form
      method="POST"
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setError(undefined);
        form.handleSubmit();
      }}
    >
      <h2>Inloggen</h2>
      {error && <AuthError>{error}</AuthError>}
      <form.Field name="email">
        {(field) => (
          <Field label="E-mailadres">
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
      <div className={styles.passwordField}>
        <form.Field name="password">
          {(field) => (
            <Field label="Wachtwoord">
              <PasswordInput
                id={field.name}
                name={field.name}
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                onBlur={field.handleBlur}
                autoComplete="current-password"
                required
              />
            </Field>
          )}
        </form.Field>
        <a className={styles.forgotLink} href={ROUTES.FORGOT_PASSWORD.url}>
          Wachtwoord vergeten?
        </a>
      </div>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button pending={isSubmitting} className={styles.submit}>
            Inloggen
          </Button>
        )}
      </form.Subscribe>
      <p className={styles.note}>
        Geen account? Accounts worden aangemaakt door het bestuur. Vraag het aan
        de praeses.
      </p>
    </form>
  );
}
