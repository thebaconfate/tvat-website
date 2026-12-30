import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button } from "./Button";
import { cx } from "./cx";
import styles from "./Dialog.module.css";

type DialogProps = {
  title: string;
  variant?: "info" | "success" | "warning" | "error";
  children: ReactNode;
  onClose: () => void;
};

export default function Dialog({
  title,
  variant = "info",
  children,
  onClose,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className={cx(styles.dialog, styles[variant])}
      aria-labelledby={titleId}
      onClose={onClose}
    >
      <div className={styles.content}>
        <h2 id={titleId}>{title}</h2>
        <div className={styles.message}>{children}</div>
        <Button variant="secondary" onClick={() => ref.current?.close()}>
          Sluiten
        </Button>
      </div>
    </dialog>
  );
}
