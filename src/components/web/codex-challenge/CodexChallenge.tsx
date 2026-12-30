import { Button } from "@/components/ui/Button";
import type { Song } from "@/lib/codex-challenge";
import { useEffect, useRef, useState } from "react";
import Challenge from "./Challenge";
import Practice from "./Practice";
import {
  GROUPS,
  MAX_SCORE,
  PASS_SCORE,
  POINTS_PER_SONG,
  SONGS_ASKED,
  type FlagImages,
  type GroupKey,
} from "./songGroups";
import styles from "./CodexChallenge.module.css";

// "4 Nederlandse, 3 Franse, 2 Duitse en 1 in een andere taal"
const askedSongs = new Intl.ListFormat("nl-BE").format(
  GROUPS.map(({ amount, description }) => `${amount} ${description}`),
);

type Props = {
  songs: Record<GroupKey, Song[]>;
  flagImages: FlagImages;
};

export default function CodexChallenge({ songs, flagImages }: Props) {
  const [mode, setMode] = useState<"start" | "practice" | "challenge">("start");
  const top = useRef<HTMLDivElement>(null);
  const previousMode = useRef(mode);

  // Starting or stopping replaces the whole page, so begin at its top again.
  useEffect(() => {
    if (previousMode.current === mode) return;
    previousMode.current = mode;
    top.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [mode]);

  const stop = () => setMode("start");

  return (
    <div ref={top} tabIndex={-1} className={styles.top}>
      {mode === "practice" && (
        <div className={styles.game}>
          <Practice songs={songs} flagImages={flagImages} onStop={stop} />
        </div>
      )}
      {mode === "challenge" && (
        <div className={styles.game}>
          <Challenge songs={songs} flagImages={flagImages} onStop={stop} />
        </div>
      )}
      {mode === "start" && (
        <>
          <section className={styles.hero}>
            <div>
              <h1>Codex challenge</h1>
              <p>
                Hoe goed ken jij de codex? Oefen met willekeurige liederen, of
                waag je aan de challenge.
              </p>
            </div>
            <img src="/codexkennis-challenge-pin.svg" alt="" />
          </section>
          <div className={styles.modes}>
            <section>
              <h2>Oefenen</h2>
              <p>
                Kies een taal en je krijgt een willekeurig lied, zo vaak je wil.
                Bij veel liederen staat een opname om mee te zingen.
              </p>
              <Button variant="secondary" onClick={() => setMode("practice")}>
                Oefenen
              </Button>
            </section>
            <section>
              <h2>De challenge</h2>
              <p>
                Zing van elk lied de eerste strofe en het refrein, met codex,
                tenzij anders vermeld.
              </p>
              <ul className={styles.rules}>
                <li>
                  <strong>{SONGS_ASKED} liederen:</strong> {askedSongs}
                </li>
                <li>
                  <strong>{POINTS_PER_SONG} punten per lied,</strong> dus{" "}
                  {MAX_SCORE} in totaal
                </li>
                <li>
                  <strong>Geslaagd</strong> vanaf {PASS_SCORE} op {MAX_SCORE}
                </li>
              </ul>
              <Button onClick={() => setMode("challenge")}>
                Challenge starten
              </Button>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
