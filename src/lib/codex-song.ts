import { z } from "zod/v4";

const text = z.string().trim().min(1);

const repeat = z.strictObject({
  times: z.int().min(2).max(4),
  label: text,
});

const instruction = z.strictObject({ type: z.literal("instruction"), text });

const group = z.strictObject({
  type: z.literal("group"),
  repeat,
  get content() {
    return z.array(z.union([text, instruction, group])).min(1);
  },
});

const content = z.array(z.union([text, instruction, group])).min(1);

const block = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("stanza"), content }),
  z.strictObject({ type: z.literal("chorus"), name: text, content }),
  z.strictObject({
    type: z.literal("chorusRef"),
    name: text,
    repeat: repeat.optional(),
  }),
  instruction,
]);

const media = z.strictObject({
  src: z.union(
    [
      z.url({ protocol: /^https$/ }),
      z.string().regex(/^[a-z0-9-]+\.(mp3|m4a)$/),
    ],
    { error: "Expected an https link or a file name such as vatlied.mp3" },
  ),
  label: text.optional(),
});

export const codexSongSchema = z
  .strictObject({
    title: text,
    section: z.enum([
      "club",
      "official",
      "dutch",
      "french",
      "german",
      "english",
      "other",
    ]),
    club: text.optional(),
    page: z.int().positive().optional(),
    text: text.optional(),
    melody: text.optional(),
    media: z.array(media).default([]),
    body: z.array(block).min(1),
  })
  .superRefine(({ body }, ctx) => {
    const choruses = new Set<string>();
    body.forEach((item, index) => {
      const report = (message: string) =>
        ctx.addIssue({ code: "custom", path: ["body", index], message });
      if (item.type === "chorus") {
        if (choruses.has(item.name))
          report(`Chorus "${item.name}" is defined twice`);
        choruses.add(item.name);
      }
      if (item.type === "chorusRef" && !choruses.has(item.name))
        report(`Chorus "${item.name}" is not defined above`);
    });
  });

export type CodexSong = z.infer<typeof codexSongSchema>;
export type CodexContent = z.infer<typeof content>;
