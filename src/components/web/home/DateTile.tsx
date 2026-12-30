import { formatDate } from "@/lib/domain/datetime";
import styles from "./DateTile.module.css";

type Props = { date: Date; locale: string };

const timeZone = "Europe/Brussels";

export default function DateTile({ date, locale }: Props) {
  return (
    <div className={styles.tile} aria-hidden="true">
      <span className={styles.month}>
        {formatDate(date, locale, { month: "short", timeZone })}
      </span>
      <span className={styles.day}>
        {formatDate(date, locale, { day: "numeric", timeZone })}
      </span>
    </div>
  );
}
