import { useEffect, useState } from "react";
import styles from "./SaintVeCountdown.module.css";

function createStVDate(today: Date) {
  const year = today.getFullYear();
  const november = 11 - 1; // months are indexed from 0
  const day = 20;
  const beginHour = 12;
  const endHour = beginHour + 6;
  const thisYearNormalStartDate = new Date(year, november, day, beginHour);
  const thisYearNormalEndDate: Date = new Date(thisYearNormalStartDate);
  thisYearNormalEndDate.setHours(endHour);
  const normalDate =
    today.getTime() > thisYearNormalEndDate.getTime()
      ? new Date(year + 1, november, day, beginHour)
      : thisYearNormalStartDate;
  const sunday = 0;
  const saturday = 6;
  // In the weekend, it's celebrated on the Friday before.
  if (normalDate.getDay() === sunday) normalDate.setDate(day - 2);
  else if (normalDate.getDay() === saturday) normalDate.setDate(day - 1);
  const endDate = new Date(normalDate);
  endDate.setHours(endHour);
  return { startDate: normalDate, endDate: endDate };
}

function calcDifferenceInDates(date1: Date, date2: Date) {
  if (date1.getTime() >= date2.getTime())
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
    };
  const diffInMilis = date2.getTime() - date1.getTime();
  const secondInMilis = 1000;
  const minuteInMilis = secondInMilis * 60;
  const hourInMilis = 60 * minuteInMilis;
  const dayInMilis = 24 * hourInMilis;
  return {
    days: Math.floor(diffInMilis / dayInMilis),
    hours: Math.floor((diffInMilis % dayInMilis) / hourInMilis),
    minutes: Math.floor((diffInMilis % hourInMilis) / minuteInMilis),
    seconds: Math.floor((diffInMilis % minuteInMilis) / secondInMilis),
  };
}

const RADIUS = 46;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const UNITS = [
  { key: "days", label: "dagen", max: 364, color: "var(--color-primary)" },
  { key: "hours", label: "uren", max: 23, color: "var(--color-warning)" },
  { key: "minutes", label: "minuten", max: 59, color: "var(--color-success)" },
  { key: "seconds", label: "seconden", max: 59, color: "var(--color-danger)" },
] as const;

/**
 * Counts down to the next Saint-Vé: its date, and a ring for each unit that
 * fills up as it gets closer. Two elements, for the two columns of the page.
 */
export default function SaintVeCountdown() {
  // Unknown until it runs in the browser: the server's clock and time zone can differ.
  const [now, setNow] = useState<Date>();

  useEffect(() => {
    setNow(new Date());
    const interval = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const saintVe = now && createStVDate(now);
  const remaining =
    now && saintVe && calcDifferenceInDates(now, saintVe.startDate);

  return (
    <>
      <div className={styles.intro}>
        <h2>Aftellen naar Saint-Vé</h2>
        <p className={styles.date}>
          {saintVe?.startDate.toLocaleDateString("nl-BE", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </p>
      </div>
      <div className={styles.rings} role="timer">
        {UNITS.map(({ key, label, max, color }) => {
          const value = remaining?.[key];
          const filled = value === undefined ? 0 : 1 - value / max;
          return (
            <div key={key} className={styles.ring}>
              <svg viewBox="0 0 100 100" aria-hidden="true">
                <circle className={styles.track} cx="50" cy="50" r={RADIUS} />
                <circle
                  className={styles.arc}
                  cx="50"
                  cy="50"
                  r={RADIUS}
                  stroke={color}
                  strokeDasharray={`${Math.max(0, filled) * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                />
              </svg>
              <div className={styles.label}>
                <span className={styles.value}>{value ?? "–"}</span>
                <span>{label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
