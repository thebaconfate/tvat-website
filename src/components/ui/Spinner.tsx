import { LoaderCircle } from "lucide-react";
import { cx } from "./cx";
import styles from "./Spinner.module.css";

type SpinnerProps = {
  size?: number;
  className?: string;
};

export default function Spinner({ size = 16, className }: SpinnerProps) {
  return (
    <LoaderCircle
      size={size}
      className={cx(styles.spinner, className)}
      aria-hidden="true"
    />
  );
}
