import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cx } from "./cx";
import {
  dismissToast,
  getToasts,
  subscribeToToasts,
  type ToastData,
} from "./toast";
import styles from "./Toaster.module.css";

const VISIBLE_MS = 5_000;
const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

/** Where the messages of `toast` appear. Put one on a page that uses them. */
export default function Toaster() {
  const toasts = useSyncExternalStore(subscribeToToasts, getToasts, getToasts);

  return (
    <div className={styles.toaster} aria-live="polite">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} />
      ))}
    </div>
  );
}

function Toast({ toast: { id, variant, message } }: { toast: ToastData }) {
  const [paused, setPaused] = useState(false);
  const Icon = ICONS[variant];

  useEffect(() => {
    if (variant === "error" || paused) return;
    const timeout = setTimeout(() => dismissToast(id), VISIBLE_MS);
    return () => clearTimeout(timeout);
  }, [id, variant, paused]);

  return (
    <div
      className={cx(styles.toast, styles[variant])}
      role={variant === "error" ? "alert" : undefined}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon size={20} className={styles.icon} aria-hidden="true" />
      <p className={styles.message}>{message}</p>
      <button
        type="button"
        className={styles.close}
        aria-label="Melding sluiten"
        onClick={() => dismissToast(id)}
      >
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
