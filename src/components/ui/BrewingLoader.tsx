import type { ReactNode } from "react";
import { cx } from "./cx";
import styles from "./BrewingLoader.module.css";

type BrewingLoaderProps = {
  children: ReactNode;
  size?: "small" | "large" | "fill";
  className?: string;
};

/** The pot of the krambambouli brewer on its fire, with what is loading beside it. */
export default function BrewingLoader({
  children,
  size = "small",
  className,
}: BrewingLoaderProps) {
  return (
    <p className={cx(styles.loader, styles[size], className)} role="status">
      <svg
        viewBox="484 800 700 700"
        aria-hidden="true"
        className={styles.icon}
        fill="none"
        stroke="currentColor"
        strokeWidth="24"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g strokeWidth="22">
          <path
            className={styles.steam}
            pathLength="100"
            d="M716 960C676 924 758 896 722 858C700 834 716 818 726 806"
          />
          <path
            className={styles.steam}
            pathLength="100"
            d="M946 960C986 924 904 896 940 858C962 834 946 818 936 806"
          />
        </g>
        <g className={styles.spoon}>
          <path d="M806 850L846 1040" />
          <path d="M800 822L806 850" strokeWidth="46" />
        </g>
        <ellipse cx="834" cy="1042" rx="205" ry="62" />
        <path
          d="M676 1050Q834 1004 992 1050Q940 1084 834 1084Q728 1084 676 1050Z"
          fill="currentColor"
          stroke="none"
        />
        <path d="M632 1070L605 1110L650 1160Q664 1180 657 1206Q640 1254 646 1282Q654 1304 676 1320Q750 1362 834 1362Q920 1362 994 1320Q1018 1302 1023 1262Q1022 1226 1011 1192Q1006 1172 1018 1160L1047 1112L1034 1070" />
        <path d="M668 1330L636 1402M1002 1330L1032 1402" />
        <g fill="currentColor" stroke="none">
          <path
            className={styles.flame}
            d="M700 1450C684 1424 716 1416 716 1382C742 1406 756 1424 742 1450Z"
          />
          <path
            className={styles.flame}
            d="M762 1450C742 1418 780 1410 786 1384C808 1408 826 1424 808 1450Z"
          />
          <path
            className={styles.flame}
            d="M856 1450C838 1420 874 1410 876 1382C900 1408 916 1424 900 1450Z"
          />
          <path
            className={styles.flame}
            d="M924 1450C908 1424 944 1412 948 1384C970 1408 984 1424 968 1450Z"
          />
        </g>
        <path d="M640 1452L1028 1480M640 1480L1028 1452" />
      </svg>
      {children}
    </p>
  );
}
