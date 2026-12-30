import type { ReactNode } from "react";
import { cx } from "./cx";
import styles from "./Loading.module.css";
import Spinner from "./Spinner";

type LoadingProps = {
  children: ReactNode;
  className?: string;
};

/** A spinner with a text, in the place of content that isn't there yet. */
export default function Loading({ children, className }: LoadingProps) {
  return (
    <p className={cx(styles.loading, className)} role="status">
      <Spinner size={20} />
      {children}
    </p>
  );
}
