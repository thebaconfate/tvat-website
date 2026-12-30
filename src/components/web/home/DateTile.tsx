import { formatDate } from "@/lib/domain/datetime";
import styles from "./DateTile.module.css";

type Props = { date: Date; locale: string };

const timeZone = "Europe/Brussels";

/** The day and month as a calendar page. Decorative: the full date is in the text next to it. */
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
