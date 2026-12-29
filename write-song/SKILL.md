---
name: write-song
description: >-
  Write a song as a Flipbook Score file and export it as audio. Covers the
  song plan, chords, melody, rhythm, sounds, mix, the .score.yml format, and
  how to check a song without hearing it. Use when the user asks to write,
  compose, change, or fix a song, a beat, a jingle, a loop, or background
  music with Flipbook, or mentions track.score.yml or flipbook score.
when-to-use: >-
  write a song, compose music, make a beat, jingle, soundtrack for a video,
  change this song, track.score.yml, .score.yml, flipbook score
argument-hint: mood, length, and use of the song
---

# Write a song

A Flipbook song is one text file, `track.score.yml`. Flipbook Score turns it into `track.wav`, `track.mid`, and `beats.json`. The deliverable is a song that exports cleanly, not a description of one.

You cannot hear the result. Plan the song, measure it, and let the user listen. Never say that it sounds good. Say what you wrote and what you measured.

This contract matches `@flipbook-md/score` 0.3.0 and the `flipbook` CLI 0.15.1.

## Limits to tell the user about

- A song lasts at most 60 seconds.
- There are no voices, lyrics, recordings, or samples. Every sound comes from a formula.
- For "like <artist or song>", use the mood, tempo, and instruments. Write a new tune.

## Before writing

You need the mood, the length, and the use (a song to listen to, a loop, or music under a video). Use what the user said and choose the rest yourself. Ask only when you have no mood and no use. State your choices in one or two lines.

To change an existing song, read its file first and change only what the user asked for. Never replace a song to start again: make a new folder.

## Set up

Needs Node.js 22 or newer.

```bash
npm ls -g flipbook-md @flipbook-md/score
npm install -g flipbook-md@latest @flipbook-md/score@latest
```

Run the second command only when a package is missing or older than the versions above. Ask first, because it changes the user's computer.

```bash
flipbook score new <folder> --title "<title>"
flipbook score check <folder>
flipbook score export <folder>
```

`new` needs a new or empty folder and makes `project.yml` and a short starter song in `track.score.yml`. Replace the starter's content with your song. `check` plays the whole song without saving it. `export` writes to `<folder>/build/`.

## Workflow

1. Plan the sections, tempo, scale, and chords.
2. Write the chords and bass, then the drums, then the tune.
3. Run `check` and fix every error. Each error gives the line and a hint.
4. Measure the song (see **Check without hearing**). Fix what is not on purpose, and measure again.
5. Export, then ask the user to listen. Change one or two things per round.

[examples/night-drive.score.yml](examples/night-drive.score.yml) is a complete 43-second song made this way. Read it before you write your first song. Use its structure, not its tune.

## Plan

Work in bars. With 4 beats per bar:

- seconds = beats × 60 ÷ bpm
- 16 bars at 108 bpm = 64 beats = 35.6 seconds

Choose the bpm, count the bars that fit, and add 2 to 3 seconds to `duration` so the last note can fade.

| Mood | bpm | Mode |
| --- | --- | --- |
| Calm, dreamy | 60–85 | `major_pentatonic`, `lydian` |
| Sad, thoughtful | 65–90 | `minor`, `dorian` |
| Warm, relaxed groove | 80–100 | `dorian`, `mixolydian` |
| Happy, bright | 105–130 | `major` |
| Dark, tense | 90–140 | `phrygian`, `harmonic_minor` |
| Driving, electronic | 115–140 | `minor` |

These are starting points, not rules.

A song needs change. Plan sections of 4 or 8 bars, and let parts enter and leave between them:

| Section | Bars | What plays |
| --- | --- | --- |
| Intro | 4 | Chords and one moving part |
| Groove | 4 | Add bass, kick, hat |
| Chorus | 8 | Add snare and the tune; rest something from before |
| Ending | 2 | Drums stop, then one long last chord |

For a loop, skip the intro and the ending. Set `duration` to exactly the length of the bars and keep the last notes short.

## How notes line up

This is where most songs go wrong.

- **A part plays one note at a time.** A chord of three notes needs three parts.
- **`notes` ignores bars.** Each hit takes the next note, and the list starts again at its end. Count the hits in the rhythm: with 6 hits per bar and one chord per bar, write 6 notes for each chord. The list must hold a whole number of bars.
- **A pattern repeats on its own length.** With the default `step: 0.25`, 16 characters are one bar of 4 beats. Use 16, 32, or 64.
- **Rhythm and melody start again at `from`, and in every block.** Put `from` on the first beat of a bar, and on the first bar of the chord cycle.
- **`from` and `to` are beats, counted from 0.** Bar 5 starts at beat 16. `to` is the beat where the part stops, so bars 5 to 8 are `from: 16, to: 32`.
- **`notes` does not follow `scale`.** Check each written note against the scale yourself. The other melody rules always stay in it.

Chords that work, one per bar:

| Key | Chords | Notes |
| --- | --- | --- |
| A minor | Am F C G | A C E · F A C · C E G · G B D |
| A minor | Am Dm Em Am | A C E · D F A · E G B · A C E |
| C major | C G Am F | C E G · G B D · A C E · F A C |
| D dorian | Dm G Dm C | D F A · G B D · D F A · C E G |

Between chords, move each chord part to the nearest note. Jumps in the middle parts sound restless.

## Write the parts

- **Bass:** mostly the chord's root, between E1 and G2. Put a hit on beat 1, and share some hits with the kick.
- **Chords:** between G3 and G4, long and quiet.
- **Drums:** kick on beats 1 and 3, or on all four for dance. Snare on beats 2 and 4. Hat on the steps between.
- **Tune:** mostly between E4 and A5, higher or louder than the chords. Use a chord note on strong beats and steps between them. Leave rests: a tune has to breathe. Write a short idea, repeat it, and change its end.
- **Ending:** the home chord, with every other part stopped before it.

Write the tune with `notes`. The rules `markov`, `lsystem`, and `logistic` are good for a moving background, but they do not make a tune people remember. With them:

- Another `seed` on the part gives another version. Try several.
- They do not know the chords. Prefer a pentatonic scale, or one chord held for the whole section.
- The music also depends on the part's `id`. Before you rename a part, set `seedName` to its old `id`.

## Sounds

Tested starting points. The example song has more.

```yaml
sounds:
  kick:
    kind: additive
    partials: [2.5]
    pitch: "30 * exp(-35 * t)"
    envelope: { attack: 0.001, decay: 0.3, sustain: 0 }
  snare:
    kind: noise
    filter: band
    cutoff: "1200 + 3000 * exp(-30 * t)"
    q: 0.7
    envelope: { attack: 0, decay: 0.18, sustain: 0 }
  hat: { kind: noise, filter: high, cutoff: 8000, envelope: { attack: 0, decay: 0.05, sustain: 0 } }
  bass:
    kind: fm
    ratio: 1
    index: "2.5 * exp(-6 * t)"
    envelope: { attack: 0.005, decay: 0.4, sustain: 0.6, release: 0.08 }
  pad:
    kind: additive
    partials: [1, 0.4, 0.25, 0.1]
    envelope: { attack: 0.3, decay: 1, sustain: 0.7, release: 0.5 }
  pluck: { kind: resonator, modes: [1, 2, 3, 4, 5], decay: 0.9, envelope: { release: 0.2 } }
  bell:
    kind: fm
    ratio: 3.5
    index: "2 * velocity * exp(-5 * t)"
    envelope: { attack: 0.002, decay: 0.8, sustain: 0, release: 0.3 }
  organ:
    kind: additive
    partials: [1, 0.6, 0.3, 0.3, 0, 0.15]
    envelope: { attack: 0.02, release: 0.1 }
  flute:
    kind: additive
    partials: [1, 0.25, 0.08]
    pitch: "0.15 * sin(33 * t) * min(1, 2 * t)"
    envelope: { attack: 0.06, sustain: 1, release: 0.15 }
  riser:
    kind: noise
    filter: band
    cutoff: "300 * exp(0.9 * t)"
    q: 3
    envelope: { attack: 3.5, sustain: 1, release: 0.1 }
```

- More strong partials, or a higher `index`, sound brighter and harder.
- A whole-number `ratio` sounds like an instrument. Others, such as 3.5, sound like a bell.
- `sustain: 0` fades by itself, for drums and plucks. A higher `sustain` holds, for pads and tunes.
- `attack` over 0.1 sounds soft and late. Do not use it for drums or a fast tune.
- `riser` fits a note of about 4 seconds. Longer notes need a smaller number than 0.9.

Formulas work in `partials`, `index`, `cutoff`, and `pitch`:

- Names: `t` (seconds since the note began), `beat` (since the track began), `freq` (Hz), `velocity` (0 to 1).
- Operators: `+ - * / ^` and parentheses.
- Functions: `sin cos exp log abs` with one value, `min max` with two.

Put a formula in quotes. A formula that divides by zero or grows too large stops the export.

## Mix

- Start with kick 0.8, bass 0.8, tune 0.75, snare 0.7, plucks 0.6, each chord part 0.45, hat 0.45.
- Keep kick, bass, snare, and tune near the middle. Move chord parts, plucks, and hat to `pan` 0.2–0.4, balanced left and right.
- To make something clearer, turn the others down first.

## Check without hearing

The script is in this skill's folder. It writes no files:

```bash
node <skill-folder>/scripts/measure-song.mjs <song-folder>
```

It takes a song folder or a `.score.yml` file, and `--json`. For each part it prints the notes, the range, the loudness at its strongest moment, and the bars where it plays. Then it prints the loudness of each bar, the low, middle, and high energy, and lines that start with `Look at:`.

Read it against your plan:

- Does each part play in the bars you planned?
- Is the chorus louder than the intro? 3 to 6 dB is clear.
- Is the tune one of the loudest pitched parts?
- Do two parts clash? A few short clashes are normal. Repeated ones usually mean that the notes no longer match the chords: count the hits again.
- Is there silence that you did not plan?

`Look at:` lines are hints, not errors. Nothing standing out does not mean that the song is good. Only a listener can say that.

| Warning | What to do |
| --- | --- |
| `NOTES_TRIMMED` | Stop the named parts earlier with `to`, or make `duration` longer |
| `LEVEL_REDUCED` | The whole mix was turned down. Lower the loudest gains |
| `PART_MUTED` | Remove `mute`, unless the user muted the part |

## Hand over

Export, then give the user the path to `track.wav`, the length, the sections with their times, and any warning you left. Ask what they want to change. To listen and change things by hand, they can open the parent folder in Flipbook Studio 0.7 or newer: `flipbook-studio <parent-folder>`.

| They say | Try |
| --- | --- |
| Boring | Rest a part for a section; add a variation in bar 4 or 8; change the drums |
| Too busy | Remove a part or half of its hits; leave rests in the tune |
| Muddy | Turn chords down or move them up an octave; shorten the bass `gate` |
| Harsh | Lower `index`, `cutoff`, or the upper partials; turn the hat down |
| Weak | Shorter, louder kick; bass on the kick's hits; fewer parts at once |
| Mechanical | Mix `x` and `X`; `chance: 0.85` on the hat; an off-beat hit |

For a video, `beats.json` has the times of the beats and notes in seconds, which Flipbook Motion reads.

## Format

Unknown fields are errors. Notes are written as `A2`, `C#4`, or `Bb3`. Notes under C1 or over C8 move by octaves into that range.

| Field | Values |
| --- | --- |
| `version` | `1`, required |
| `seed` | Whole number from 0, required |
| `duration` | Seconds, over 0 and at most 60, required |
| `beatsPerBar` | 1–16, default 4 |
| `scale` | `{ root: A2, mode: minor }`, required |
| `tempo` | `[{ beat: 0, bpm: 108 }]`. bpm 20–300. The first is at beat 0. A later one with `curve: linear` changes gradually |
| `sounds` | Up to 32 named sounds |
| `parts` | 1–32 parts |

Modes: `major`, `minor`, `harmonic_minor`, `dorian`, `phrygian`, `lydian`, `mixolydian`, `major_pentatonic`, `minor_pentatonic`, `blues`, `whole_tone`, `chromatic`.

### Part

| Field | Values |
| --- | --- |
| `id` | Required and unique. Starts with a letter, then letters, numbers, `-`, `_` |
| `sound` | A name from `sounds`. Without it, a simple pluck |
| `rhythm`, `melody` | Required, see below |
| `from`, `to` | Beats. Without `to`, plays to the end |
| `blocks` | `[{ from: 0, to: 16 }, { from: 32, to: 48 }]`, in order, in place of `from` and `to` |
| `gain` | 0–4, default 1 |
| `pan` | -1 left to 1 right, default 0 |
| `mute` | `true` leaves the part out |
| `seed`, `seedName` | Change or keep the part's random choices |

### Rhythm

| Rule | Fields |
| --- | --- |
| `steps` | `pattern`, up to 256 of `x` (hit), `X` (louder hit), `.` (rest) |
| `euclidean` | `pulses` hits spread over `steps` (1–64), moved by `rotate` |

Both take `step` (beats per step, 0.0625–16, default 0.25), `gate` (how much of the time to the next hit a note fills, 0.05–1, default 0.9), and `chance` (0–1, default 1).

### Melody

| Rule | Fields |
| --- | --- |
| `notes` | `notes`, 1–1000 written notes |
| `markov` | `order` 1 or 2; small random moves |
| `lsystem` | `axiom`, `grammar` such as `{ A: A+B, B: A--B }`, `iterations` 0–12; `+` and `-` move up and down the scale |
| `logistic` | `r` 3–4; low values repeat, values near 4 jump around |

All take `octave` (-4 to 4), counted from the scale's root, or from the written notes. All but `notes` take `octaves` (1–4, default 2), the size of the range.

### Sound

| Kind | Fields |
| --- | --- |
| `additive` | `partials`, 1–32 strengths from -10 to 10 |
| `fm` | `ratio` 0.01–32, `index` -100 to 100 |
| `resonator` | `modes`, 1–32 speeds from 0.1 to 64; `decay` 0.01–30 seconds |
| `noise` | `filter` `low`, `band`, or `high`; `cutoff` 20–20000 Hz; `q` 0.5–50 |

All take `pitch` (semitones added, -96 to 96) and `envelope`: `attack` and `decay` 0–10 seconds, `sustain` 0–1, `release` 0–5 seconds.
