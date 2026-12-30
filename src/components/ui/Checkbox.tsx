import type { InputHTMLAttributes, ReactNode } from "react";
import styles from "./Choice.module.css";
import { cx } from "./cx";
import Spinner from "./Spinner";

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: ReactNode;
  /** Keep the label for screen readers only, e.g. for a checkbox in a table cell. */
  hideLabel?: boolean;
  /** The change is being saved: shows a spinner beside the checkbox. */
  pending?: boolean;
};

export default function Checkbox({
  label,
  hideLabel = false,
  pending = false,
  className,
  ...props
}: CheckboxProps) {
  return (
    <label className={cx(styles.choice, className)}>
      <input
        {...props}
        type="checkbox"
        className={styles.input}
        aria-busy={pending || undefined}
      />
      <span className={hideLabel ? styles.visuallyHidden : undefined}>
        {label}
      </span>
      {pending && <Spinner className={styles.spinner} />}
    </label>
  );
}
