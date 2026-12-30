import { Button } from "@/components/ui/Button";
import { cx } from "@/components/ui/cx";
import type { Song } from "@/lib/codex-challenge";
import { useState } from "react";
import LanguagePicker from "./LanguagePicker";
import SongCard from "./SongCard";
import {
  GROUPS,
  groupOf,
  MAX_SCORE,
  PASS_SCORE,
  POINTS_PER_SONG,
  randomSong,
  SONGS_ASKED,
  type FlagImages,
  type GroupKey,
} from "./songGroups";
import styles from "./CodexChallenge.module.css";

type Props = {
  songs: Record<GroupKey, Song[]>;
  flagImages: FlagImages;
  onStop: () => void;
};

type ScoredSong = { song: Song; points: number };

const pointStyles = [styles.zero, styles.one, styles.two];
const pointsText = (points: number) =>
  points === 1 ? "1 punt" : `${points} punten`;
const total = (scored: ScoredSong[]) =>
  scored.reduce((sum, { points }) => sum + points, 0);

/** Ten random songs, scored one by one, with the result at the end. */
export default function Challenge({ songs, flagImages, onStop }: Props) {
  const [scored, setScored] = useState<ScoredSong[]>([]);
  // The song being sung: it still needs its points.
  const [song, setSong] = useState<Song>();
  const [confirmStop, setConfirmStop] = useState(false);

  const score = total(scored);
  const finished = scored.length === SONGS_ASKED;
  const inGroup = (key: GroupKey) =>
    scored.filter((s) => groupOf(s.song) === key);
  const remaining = Object.fromEntries(
    GROUPS.map(({ key, amount }) => [key, amount - inGroup(key).length]),
  ) as Record<GroupKey, number>;

  const givePoints = (points: number) => {
    if (!song) return;
    setScored([...scored, { song, points }]);
    setSong(undefined);
  };

  const undo = () => {
    setSong(scored.at(-1)?.song);
    setScored(scored.slice(0, -1));
  };

  const restart = () => {
    setScored([]);
    setSong(undefined);
  };

  const undoButton = scored.length > 0 && !song && (
    <Button variant="tertiary" onClick={undo}>
      Laatste score aanpassen
    </Button>
  );

  return (
    <>
      <div className={styles.bar}>
        <h2>
          {finished
            ? "Resultaat"
            : `Lied ${scored.length + 1} van ${SONGS_ASKED}`}
        </h2>
        <p className={styles.score}>
          <strong>{score}</strong> / {MAX_SCORE}
        </p>
      </div>
      <ol className={styles.progress} aria-label="Punten per lied">
        {Array.from({ length: SONGS_ASKED }, (_, i) => (
          <li
            key={i}
            className={cx(scored[i] && pointStyles[scored[i].points])}
          >
            <span>
              {scored[i] ? pointsText(scored[i].points) : "nog niet gezongen"}
            </span>
          </li>
        ))}
      </ol>

      {finished ? (
        <>
          <div
            className={cx(
              styles.result,
              score >= PASS_SCORE ? styles.passed : styles.failed,
            )}
            role="status"
          >
            <p className={styles.verdict}>
              {score >= PASS_SCORE ? "Geslaagd!" : "Niet geslaagd"}
            </p>
            <p>
              Je haalde {score} op {MAX_SCORE}.
              {score < PASS_SCORE &&
                ` Je hebt er minstens ${PASS_SCORE} nodig.`}
            </p>
          </div>
          <div className={styles.overview}>
            {GROUPS.map(({ key, label, amount }) => (
              <section key={key}>
                <h3>
                  {label}
                  <span>
                    {total(inGroup(key))} / {amount * POINTS_PER_SONG}
                  </span>
                </h3>
                <ul>
                  {inGroup(key).map(({ song, points }) => (
                    <li key={song.id}>
                      <span>{song.title}</span>
                      <span>{points}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <div className={styles.actions}>
            <Button onClick={restart}>Opnieuw</Button>
            <Button variant="secondary" onClick={onStop}>
              Naar het begin
            </Button>
            {undoButton}
          </div>
        </>
      ) : (
        <>
          {song ? (
            <>
              <SongCard song={song} />
              <div className={styles.points}>
                <h3>Hoeveel punten?</h3>
                <div>
                  {[2, 1, 0].map((points) => (
                    <Button
                      key={points}
                      variant="secondary"
                      onClick={() => givePoints(points)}
                    >
                      {pointsText(points)}
                    </Button>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <h3>Kies een taal voor het volgende lied</h3>
              <LanguagePicker
                flagImages={flagImages}
                remaining={remaining}
                onPick={(group) =>
                  setSong(
                    randomSong(
                      songs[group],
                      scored.map((s) => s.song),
                    ),
                  )
                }
              />
            </>
          )}
          <div className={styles.actions}>
            {confirmStop ? (
              <>
                <p>Stoppen? Je score gaat verloren.</p>
                <Button variant="danger" onClick={onStop}>
                  Stoppen
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => setConfirmStop(false)}
                >
                  Verder zingen
                </Button>
              </>
            ) : (
              <>
                {undoButton}
                <Button
                  variant="tertiary"
                  onClick={() =>
                    scored.length > 0 || song ? setConfirmStop(true) : onStop()
                  }
                >
                  Stoppen
                </Button>
              </>
            )}
          </div>
        </>
      )}
    </>
  );
}
