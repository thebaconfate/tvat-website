import { LoaderCircle } from "lucide-react";
import { cx } from "./cx";
import styles from "./Spinner.module.css";

type SpinnerProps = {
  size?: number;
  className?: string;
};

/**
 * Shows that something is in progress. Only visible after 300 ms, so quick
 * requests don't flash. Set `aria-busy` on the element it belongs to: the
 * spinner itself is hidden from screen readers.
 */
export default function Spinner({ size = 16, className }: SpinnerProps) {
  return (
    <LoaderCircle
      size={size}
      className={cx(styles.spinner, className)}
      aria-hidden="true"
    />
  );
}
