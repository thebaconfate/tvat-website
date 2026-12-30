import { LanguageEnum, type Song } from "@/lib/codex-challenge";

export type GroupKey = "dutch" | "french" | "german" | "other";

/** The flag image URLs, prepared with getImage() by CodexChallengePage.astro. */
export type FlagImages = Record<GroupKey, string>;

export type SongGroup = {
  key: GroupKey;
  label: string;
  /** After a number of songs, e.g. "4 Nederlandse". */
  description: string;
  /** How many songs of this group the challenge asks. */
  amount: number;
};

export const GROUPS: SongGroup[] = [
  { key: "dutch", label: "Nederlands", description: "Nederlandse", amount: 4 },
  { key: "french", label: "Frans", description: "Franse", amount: 3 },
  { key: "german", label: "Duits", description: "Duitse", amount: 2 },
  {
    key: "other",
    label: "Anders",
    description: "in een andere taal",
    amount: 1,
  },
];

export const SONGS_ASKED = GROUPS.reduce((sum, { amount }) => sum + amount, 0);
export const POINTS_PER_SONG = 2;
export const MAX_SCORE = SONGS_ASKED * POINTS_PER_SONG;
export const PASS_SCORE = MAX_SCORE / 2;

export function groupOf(song: Song): GroupKey {
  switch (song.language) {
    case LanguageEnum.DUTCH:
      return "dutch";
    case LanguageEnum.FRENCH:
      return "french";
    case LanguageEnum.GERMAN:
      return "german";
    default:
      return "other";
  }
}

/** A random song, but none of `exclude`. */
export function randomSong(songs: Song[], exclude: Song[]): Song | undefined {
  const excluded = new Set(exclude.map(({ id }) => id));
  const choices = songs.filter(({ id }) => !excluded.has(id));
  return choices[Math.floor(Math.random() * choices.length)];
}
