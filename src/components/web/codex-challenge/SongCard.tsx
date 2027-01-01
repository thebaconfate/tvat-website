import card from "@/components/ui/Card.module.css";
import { cx } from "@/components/ui/cx";
import { youtubeVideoId, type Song } from "@/lib/codex-challenge";
import styles from "./SongCard.module.css";

type Props = {
  song: Song;
  /** Show the song's YouTube recording, if it has one (when practising). */
  showRecording?: boolean;
};

export default function SongCard({ song, showRecording = false }: Props) {
  const videoId =
    showRecording && song.youtube ? youtubeVideoId(song.youtube) : undefined;

  return (
    <div className={cx(card.card, styles.card)} aria-live="polite">
      <p className={styles.page}>Pagina {song.page}</p>
      <p className={styles.title}>{song.title}</p>
      {song.description && <p>{song.description}</p>}
      {videoId && (
        <iframe
          key={videoId}
          className={styles.recording}
          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
          title={`Opname: ${song.title}`}
          loading="lazy"
          allow="encrypted-media; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      )}
    </div>
  );
}
