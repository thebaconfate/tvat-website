import { useState } from "react";
import { revalidateLogic, useForm } from "@tanstack/react-form";
import { Check } from "lucide-react";
import z4 from "zod/v4";
import styles from "@/components/web/shared/AuthForm.module.css";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { firstError } from "@/components/ui/firstError";
import PasswordInput from "@/components/ui/PasswordInput";
import AuthError from "@/components/web/shared/AuthError";
import { API_ROUTES, ROUTES } from "@/lib/routes";
import { passwordSchema } from "@/lib/domain/users";

type Props = {
  token?: string;
};

type FormState = "edit" | "success" | "error" | "invalidLink";

export default function ResetPasswordForm({ token }: Props) {
  const [formState, setFormState] = useState<FormState>(
    token ? "edit" : "invalidLink",
  );
  const form = useForm({
    defaultValues: {
      password: "",
      passwordConfirm: "",
    },
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: z4
        .object({
          // TODO: Refactor this to use a better password validator to force a good
          // password
          password: passwordSchema,
          passwordConfirm: z4.string(),
        })
        .refine((value) => value.password === value.passwordConfirm, {
          error: "Wachtwoorden komen niet overeen",
          path: ["passwordConfirm"],
        }),
    },
    onSubmit: async ({ value }) => {
      try {
        const response = await fetch(API_ROUTES.AUTH.RESET_PASSWORD.url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: value.password, token }),
        });
        if (response.ok) setFormState("success");
        // 400: the token doesn't exist, was used already or is too old.
        else setFormState(response.status === 400 ? "invalidLink" : "error");
      } catch (e) {
        console.error(e);
        setFormState("error");
      }
    },
  });

  if (formState === "success")
    return (
      <div className={styles.form} role="status">
        <div className={styles.statusIcon}>
          <Check size={28} aria-hidden="true" />
        </div>
        <h2>Wachtwoord gewijzigd</h2>
        <p>Je kan nu inloggen met je nieuwe wachtwoord.</p>
        <a href={ROUTES.LOGIN.url} className={styles.buttonLink}>
          Naar inloggen
        </a>
      </div>
    );

  if (formState === "invalidLink")
    return (
      <div className={styles.form} role="status">
        <h2>Deze link werkt niet</h2>
        <p>
          De link is ongeldig, al gebruikt of ouder dan 10 minuten. Vraag een
          nieuwe aan om je wachtwoord te kiezen.
        </p>
        <a href={ROUTES.FORGOT_PASSWORD.url} className={styles.buttonLink}>
          Vraag een nieuwe link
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
      <h2>Nieuw wachtwoord</h2>
      {formState === "error" && (
        <AuthError>
          Je wachtwoord kon niet gewijzigd worden. Probeer het straks opnieuw.
        </AuthError>
      )}
      <form.Field name="password">
        {(field) => (
          <Field
            label="Nieuw wachtwoord"
            hint="Minstens 8 tekens, met een kleine letter, een hoofdletter, een cijfer en een speciaal teken."
            error={firstError(field.state.meta.errors)}
          >
            <PasswordInput
              id={field.name}
              name={field.name}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              autoComplete="new-password"
              required
            />
          </Field>
        )}
      </form.Field>
      <form.Field name="passwordConfirm">
        {(field) => (
          <Field
            label="Bevestig wachtwoord"
            error={firstError(field.state.meta.errors)}
          >
            <PasswordInput
              id={field.name}
              name={field.name}
              value={field.state.value}
              onChange={(e) => field.handleChange(e.target.value)}
              onBlur={field.handleBlur}
              autoComplete="new-password"
              required
            />
          </Field>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <Button pending={isSubmitting} className={styles.submit}>
            Wachtwoord wijzigen
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}
