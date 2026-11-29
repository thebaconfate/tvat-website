import type { CollectionConfig } from "astro/content/config";
import type { Loader } from "astro/loaders";
import { z } from "zod/v4";

const languages = {
  ENGLISH: "Engels",
  DUTCH: "Nederlands",
  OTHER: "Anderstalig",
  FRENCH: "Frans",
  GERMAN: "Duits",
} as const;

export const languageSchema = z.enum(languages);

export const LanguageEnum = languageSchema.enum;

export type Language = z.infer<typeof languageSchema>;

/**
 * The video id in a YouTube URL (youtube.com/watch?v=…, youtu.be/…,
 * youtube.com/shorts/… or youtube.com/embed/…), or undefined if the URL
 * is not one of those.
 */
export function youtubeVideoId(url: string): string | undefined {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return undefined;
  }
  const host = parsed.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null | undefined;
  if (host === "youtu.be") id = parsed.pathname.split("/")[1];
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, kind, rest] = parsed.pathname.split("/");
    id =
      kind === "watch"
        ? parsed.searchParams.get("v")
        : kind === "shorts" || kind === "embed" || kind === "live"
          ? rest
          : undefined;
  }
  return id && /^[\w-]{11}$/.test(id) ? id : undefined;
}

export const songSchema = z.object({
  id: z.int().positive(),
  title: z.string(),
  page: z.int().positive(),
  language: languageSchema,
  description: z.string().optional(),
  /** A recording of the song on YouTube, shown when practising. */
  youtube: z
    .url()
    .refine((url) => youtubeVideoId(url) !== undefined, {
      message: "Not a YouTube video URL",
    })
    .optional(),
});

export type Song = z.infer<typeof songSchema>;

export type SongCollection = CollectionConfig<typeof songSchema, Loader>;
