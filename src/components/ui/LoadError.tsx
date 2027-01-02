import { Button } from "./Button";
import { cx } from "./cx";
import styles from "./LoadError.module.css";
import SpiltPot from "./SpiltPot";

type Props = {
  message: string;
  onRetry: () => void;
  size?: "fill";
  className?: string;
};

export default function LoadError({
  message,
  onRetry,
  size,
  className,
}: Props) {
  return (
    <div className={cx(size && styles[size], className)} role="alert">
      {size === "fill" && <SpiltPot className={styles.pot} />}
      <p className={styles.error}>{message}</p>
      <Button variant="secondary" onClick={onRetry}>
        Opnieuw proberen
      </Button>
    </div>
  );
}
