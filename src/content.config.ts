import { file, glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { readdir } from "node:fs/promises";
import { songSchema } from "./lib/codex-challenge";
import { codexSongSchema } from "./lib/codex-song";
import { z } from "zod/v4";

const boardYears = defineCollection({
  loader: glob({
    pattern: "*-*.json",
    base: "./public/boards",
    generateId: ({ entry }) => entry.split(".")[0],
  }),
});

const photoExtensions = ["webp", "jpeg", "jpg", "png"];

const boardPhotos = defineCollection({
  loader: async () => {
    const files = await readdir("./public/boards", { recursive: true });
    const photos = new Map<string, { id: string; src: string }>();
    for (const extension of photoExtensions)
      for (const file of files)
        if (file.endsWith(`.${extension}`)) {
          const id = file.slice(0, -extension.length - 1);
          photos.set(id, { id, src: `/boards/${file}` });
        }
    return [...photos.values()];
  },
  schema: z.object({ src: z.string() }),
});

const rawSongSchema = songSchema.omit({ id: true });

type RawSong = z.infer<typeof rawSongSchema>;

const songs = defineCollection({
  loader: file("./public/songs.json", {
    parser: (text) => {
      const songs: RawSong[] = JSON.parse(text);
      return songs.map((song, index) => {
        return { ...song, id: index + 1 };
      });
    },
  }),
  schema: songSchema,
});

const codexSongs = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/codex" }),
  schema: codexSongSchema,
});

const clubSongs = defineCollection({
  loader: glob({ pattern: "*.json", base: "./src/content/club-songs" }),
  schema: codexSongSchema,
});

export const collections = {
  boardYears,
  boardPhotos,
  songs,
  codexSongs,
  clubSongs,
};
