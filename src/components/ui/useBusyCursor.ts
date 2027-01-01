import { useEffect } from "react";
import styles from "./BusyCursor.module.css";

let busyCount = 0;

export function useBusyCursor(busy: boolean) {
  useEffect(() => {
    if (!busy) return;
    busyCount += 1;
    document.documentElement.classList.add(styles.busy);
    return () => {
      busyCount -= 1;
      if (busyCount === 0)
        document.documentElement.classList.remove(styles.busy);
    };
  }, [busy]);
}
