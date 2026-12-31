import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import styles from "./AuthForm.module.css";

/** The red box above the fields that says why the form couldn't be sent. */
export default function AuthError({ children }: { children: ReactNode }) {
  return (
    <div className={styles.error} role="alert">
      <CircleAlert size={20} aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}
