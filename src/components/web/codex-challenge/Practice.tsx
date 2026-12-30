import { Button } from "@/components/ui/Button";
import type { Song } from "@/lib/codex-challenge";
import { useState } from "react";
import LanguagePicker from "./LanguagePicker";
import SongCard from "./SongCard";
import {
  groupOf,
  randomSong,
  type FlagImages,
  type GroupKey,
} from "./songGroups";
import styles from "./CodexChallenge.module.css";

type Props = {
  songs: Record<GroupKey, Song[]>;
  flagImages: FlagImages;
  onStop: () => void;
};

/** Random songs without a score, with a recording when there is one. */
export default function Practice({ songs, flagImages, onStop }: Props) {
  const [song, setSong] = useState<Song>();

  return (
    <>
      <div className={styles.bar}>
        <h2>Oefenen</h2>
        <Button variant="tertiary" onClick={onStop}>
          Stoppen
        </Button>
      </div>
      <p>Kies een taal en je krijgt een willekeurig lied uit de codex.</p>
      <LanguagePicker
        flagImages={flagImages}
        selected={song && groupOf(song)}
        onPick={(group) =>
          setSong(randomSong(songs[group], song ? [song] : []))
        }
      />
      {song && <SongCard song={song} showRecording />}
    </>
  );
}
