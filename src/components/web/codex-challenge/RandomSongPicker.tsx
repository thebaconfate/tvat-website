import React, { useState } from "react";
import styles from "./RandomSongPicker.module.css";
import {
  LanguageEnum,
  youtubeVideoId,
  type Language,
  type Song,
} from "@/lib/codex-challenge";

/** The flag image URLs, prepared with getImage() by CodexChallengePage.astro. */
export type FlagImages = {
  dutch: string;
  french: string;
  german: string;
  other: string;
};

interface Props {
  dutchSongs: Song[];
  frenchSongs: Song[];
  germanSongs: Song[];
  otherSongs: Song[];
  song?: Song;
  alreadySelectedSongs?: Set<Song>;
  setSong: (s: Song) => void;
  flagImages: FlagImages;
  /** Show the song's YouTube recording, if it has one (when practising). */
  showRecording?: boolean;
}

const limit: Record<Language, number> = {
  [LanguageEnum.DUTCH]: 4,
  [LanguageEnum.FRENCH]: 3,
  [LanguageEnum.GERMAN]: 2,
  [LanguageEnum.ENGLISH]: 1,
  [LanguageEnum.OTHER]: 1,
};

function filterLang(language: Language) {
  return function f(song: Song) {
    switch (language) {
      case LanguageEnum.ENGLISH:
      case LanguageEnum.OTHER:
        return (
          song.language === LanguageEnum.ENGLISH ||
          song.language === LanguageEnum.OTHER
        );
      default:
        return song.language === language;
    }
  };
}

export default function RandomSongPicker({
  dutchSongs,
  frenchSongs,
  germanSongs,
  otherSongs,
  song,
  alreadySelectedSongs,
  setSong,
  flagImages,
  showRecording = false,
}: Props) {
  const [error, setError] = useState<boolean>(false);
  const videoId =
    showRecording && song?.youtube ? youtubeVideoId(song.youtube) : undefined;

  function makeRandomFunction(langlist: Song[]) {
    return (_: React.MouseEvent<HTMLImageElement>) => {
      if (
        alreadySelectedSongs !== undefined &&
        [...alreadySelectedSongs].filter(filterLang(langlist[0].language))
          .length === limit[langlist[0].language]
      )
        setError(true);
      else {
        setError((prev) => (!prev ? prev : !prev));
        let randIdx;
        do {
          randIdx = Math.floor(Math.random() * langlist.length);
        } while (
          alreadySelectedSongs === undefined
            ? song !== undefined && song.title === langlist[randIdx].title
            : song !== undefined && alreadySelectedSongs.has(langlist[randIdx])
        );
        setSong(langlist[randIdx]);
      }
    };
  }

  return (
    <div className={styles.picker}>
      <div className={styles.buttons}>
        <div className={styles.langContainer}>
          <img
            className={styles.lang}
            src={flagImages.dutch}
            onClick={makeRandomFunction(dutchSongs)}
            alt="vlaamse leeuw"
          ></img>
          {alreadySelectedSongs === undefined ? (
            ""
          ) : (
            <p>
              {`${
                [...alreadySelectedSongs].filter(
                  (s) => s.language === LanguageEnum.DUTCH,
                ).length
              }/4`}
            </p>
          )}
        </div>
        <div className={styles.langContainer}>
          <img
            className={styles.lang}
            src={flagImages.french}
            onClick={makeRandomFunction(frenchSongs)}
            alt="waalse haan"
          ></img>
          {alreadySelectedSongs === undefined ? (
            ""
          ) : (
            <p>
              {`${
                [...alreadySelectedSongs].filter(
                  (s) => s.language === LanguageEnum.FRENCH,
                ).length
              }/3`}
            </p>
          )}
        </div>
        <div className={styles.langContainer}>
          <img
            className="lang"
            src={flagImages.german}
            onClick={makeRandomFunction(germanSongs)}
            alt="duitse gemeenschap logo"
          ></img>
          {alreadySelectedSongs === undefined ? (
            ""
          ) : (
            <p>
              {`${
                [...alreadySelectedSongs].filter(
                  (s) => s.language === LanguageEnum.GERMAN,
                ).length
              }/2`}
            </p>
          )}
        </div>
        <div className={styles.langContainer}>
          <img
            src={flagImages.other}
            onClick={makeRandomFunction(otherSongs)}
            alt="anders"
          ></img>
          {alreadySelectedSongs === undefined ? (
            ""
          ) : (
            <p>
              {`${
                [...alreadySelectedSongs].filter(
                  (s) =>
                    s.language === LanguageEnum.ENGLISH ||
                    s.language === LanguageEnum.OTHER,
                ).length
              }/1`}
            </p>
          )}
        </div>
      </div>
      <div className={styles.result}>
        <div className={styles.song}>
          {error ? (
            <>
              <p>Je hebt het maximum aantal liedjes van deze taal al berijkt</p>
              <p>Kies een andere taal </p>
            </>
          ) : song ? (
            <>
              <p>Titel: {song.title}</p>
              <p>Pagina: {song.page}</p>
              {song.description ? <p>{song.description}</p> : ""}
            </>
          ) : (
            ""
          )}
        </div>
        {!error && song && videoId ? (
          <iframe
            key={videoId}
            className={styles.recording}
            src={`https://www.youtube-nocookie.com/embed/${videoId}`}
            title={`Opname: ${song.title}`}
            loading="lazy"
            allow="encrypted-media; picture-in-picture"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          ></iframe>
        ) : (
          ""
        )}
      </div>
    </div>
  );
}
