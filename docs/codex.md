# Codex

Each song is a JSON file. Two collections (`src/content.config.ts`) read them, with the same
schema, `src/lib/codex-song.ts`:

- `codexSongs`, in `src/content/codex/`: the songs of the printed codex, as printed.
- `clubSongs`, in `src/content/club-songs/`: our own songs and stanzas that aren't in the codex.

The file name becomes the song's id, so use lowercase letters, digits and hyphens:
`het-vatlied.json`. The build stops when a file doesn't match the schema.

## A song

```json
{
  "title": "Het Vatlied",
  "section": "club",
  "club": "’t VAT",
  "page": 74,
  "text": "De Wizze",
  "melody": "Le grenadier de Flandre",
  "media": [{ "src": "het-vatlied.mp3", "label": "Opname" }],
  "body": [
    { "type": "instruction", "text": "Allen staan recht" },
    {
      "type": "stanza",
      "content": [
        "Dat nu tot boordevol",
        "Men onze pint volschenke",
        {
          "type": "group",
          "repeat": { "times": 2, "label": "BIS" },
          "content": ["We blijven alle dol", "Van het gerstegeschenke"]
        }
      ]
    },
    {
      "type": "chorus",
      "name": "refrein",
      "content": ["We zijn van ’t VAT", "We zuipen ons zat"]
    },
    { "type": "chorusRef", "name": "refrein" }
  ]
}
```

`title`, `section` and `body` are required. `section` is the section of the book: `club`,
`official`, `dutch`, `french`, `german`, `english` or `other`. `page` is the song's first page.
`text` and `melody` credit the writer and the tune, with the year if it is known. A `media`
`src` is an `https` link or the name of an audio file.

`body` lists the blocks in the order they are sung:

| Block         | For                                                                               |
| ------------- | --------------------------------------------------------------------------------- |
| `stanza`      | A stanza                                                                          |
| `chorus`      | A chorus, where it first appears. A different last chorus gets its own `name`     |
| `chorusRef`   | The chorus with that `name` again, with a `repeat` when it is sung more than once |
| `instruction` | An instruction or a note                                                          |

The `content` of a stanza or chorus is a list of lines. Between them can be an `instruction`, or
a `group` of one or more lines that are repeated. `times` is how often the group is sung in
total, and `label` is the word the book prints: BIS is 2, TER or TRIS 3, QUATER 4.
