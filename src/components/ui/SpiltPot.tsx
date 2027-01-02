import styles from "./SpiltPot.module.css";
import { cx } from "./cx";

export default function SpiltPot({ className }: { className?: string }) {
  return (
    <svg
      viewBox="586 800 700 700"
      aria-hidden="true"
      className={cx(styles.icon, className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="24"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g transform="rotate(88 834 1200)">
        <ellipse cx="834" cy="1042" rx="205" ry="62" />
        <path d="M632 1070L605 1110L650 1160Q664 1180 657 1206Q640 1254 646 1282Q654 1304 676 1320Q750 1362 834 1362Q920 1362 994 1320Q1018 1302 1023 1262Q1022 1226 1011 1192Q1006 1172 1018 1160L1047 1112L1034 1070" />
        <path d="M668 1330L636 1402M1002 1330L1032 1402M834 1366V1420" />
      </g>
      <g fill="currentColor" stroke="none">
        <path d="M936 1290Q990 1274 1046 1288C1042 1350 1022 1398 992 1404C962 1398 940 1350 936 1290Z" />
        <path d="M966 1376C976 1412 964 1432 940 1452H1084C1058 1434 1046 1404 1040 1350Z" />
        <path
          className={styles.puddle}
          fillRule="evenodd"
          d="M892 1456C884 1430 936 1424 984 1428C1040 1418 1100 1420 1146 1430C1206 1424 1262 1438 1266 1460C1270 1484 1206 1492 1150 1486C1090 1498 1010 1496 966 1486C920 1488 896 1476 892 1456ZM1108 1452C1150 1444 1198 1448 1222 1460C1188 1458 1150 1462 1116 1466C1100 1466 1096 1456 1108 1452Z"
        />
      </g>
      <path d="M622 1478L808 1470" />
      <path d="M622 1478L600 1476" strokeWidth="46" />
    </svg>
  );
}
