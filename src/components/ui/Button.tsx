import type React from "react";
import styles from "./Button.module.css";
import { cx } from "./cx";
import Spinner from "./Spinner";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "tertiary" | "danger" | "stepper";
  /** Its action is in progress: disables the button and shows a spinner over its text. */
  pending?: boolean;
};

export function Button({
  className,
  variant = "primary",
  pending = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      className={cx(
        styles.button,
        styles[variant],
        pending && styles.pending,
        className,
      )}
    >
      {pending ? (
        <>
          <span className={styles.pendingText}>{children}</span>
          <Spinner size={20} className={styles.spinner} />
        </>
      ) : (
        children
      )}
    </button>
  );
}
