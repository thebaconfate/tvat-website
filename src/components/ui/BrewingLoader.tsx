import type { ReactNode } from "react";
import { cx } from "./cx";
import styles from "./BrewingLoader.module.css";

type BrewingLoaderProps = {
  children: ReactNode;
  size?: "small" | "large";
  className?: string;
};

/** A pot brewing on a burner, with what is loading beside it. */
export default function BrewingLoader({
  children,
  size = "small",
  className,
}: BrewingLoaderProps) {
  return (
    <p className={cx(styles.loader, styles[size], className)} role="status">
      <svg viewBox="0 0 64 64" aria-hidden="true" className={styles.icon}>
        <g className={styles.spoon}>
          <path
            d="M25 10 L35 31"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            fill="none"
          />
          <ellipse
            cx="24"
            cy="8.5"
            rx="3"
            ry="2"
            transform="rotate(64 24 8.5)"
            fill="currentColor"
          />
        </g>
        <g fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle className={styles.bubble} cx="24" cy="24" r="2" />
          <circle className={styles.bubble} cx="40" cy="24" r="1.6" />
          <circle className={styles.bubble} cx="31" cy="24" r="2.4" />
        </g>
        <path
          d="M15 31 H49 L48.5 47 Q48.5 50 45.5 50 H18.5 Q15.5 50 15.5 47 Z"
          fill="currentColor"
        />
        <rect
          x="12.5"
          y="27"
          width="39"
          height="4.5"
          rx="1.6"
          fill="currentColor"
        />
        <path
          d="M49.5 34 H52 Q53.5 34 53.5 35.5 V37.5 Q53.5 39 52 39 H49.5 M14.5 34 H12 Q10.5 34 10.5 35.5 V37.5 Q10.5 39 12 39 H14.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g fill="currentColor">
          <path
            className={styles.flame}
            d="M21 56.4 C21 55.2 22.2 54.2 23 52.9 C23.8 54.2 25 55.2 25 56.4 Z"
          />
          <path
            className={styles.flame}
            d="M27.5 56.4 C27.5 55.2 28.7 54.2 29.5 52.9 C30.3 54.2 31.5 55.2 31.5 56.4 Z"
          />
          <path
            className={styles.flame}
            d="M34 56.4 C34 55.2 35.2 54.2 36 52.9 C36.8 54.2 38 55.2 38 56.4 Z"
          />
          <path
            className={styles.flame}
            d="M40.5 56.4 C40.5 55.2 41.7 54.2 42.5 52.9 C43.3 54.2 44.5 55.2 44.5 56.4 Z"
          />
        </g>
        <g fill="none" stroke="currentColor" strokeLinecap="round">
          <path d="M15.5 51 H48.5" strokeWidth="1.8" />
          <path d="M16.5 51 V57.5 M47.5 51 V57.5" strokeWidth="1.8" />
          <path d="M16.5 57.5 H47.5" strokeWidth="2.4" />
          <path d="M20 58.5 L17.5 63 M44 58.5 L46.5 63" strokeWidth="2" />
        </g>
      </svg>
      {children}
    </p>
  );
}
