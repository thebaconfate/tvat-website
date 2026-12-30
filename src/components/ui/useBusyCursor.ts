import { useEffect } from "react";
import styles from "./BusyCursor.module.css";

/** Add to an element to show the mug cursor over it and everything inside it. */
export const busyCursor = styles.busy;

let busyCount = 0;

/** Shows the mug cursor over the whole page while `busy` is true. */
export function useBusyCursor(busy: boolean) {
  useEffect(() => {
    if (!busy) return;
    busyCount += 1;
    document.documentElement.classList.add(busyCursor);
    return () => {
      busyCount -= 1;
      if (busyCount === 0) {
        document.documentElement.classList.remove(busyCursor);
      }
    };
  }, [busy]);
}
