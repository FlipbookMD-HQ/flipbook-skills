#!/usr/bin/env node
// Describes a Flipbook song in numbers, for someone who cannot hear it. It writes no files.
// Usage: node measure-song.mjs [song folder or .score.yml] [--json]
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const args = process.argv.slice(2);
const json = args.includes("--json");
const target = path.resolve(args.find((arg) => !arg.startsWith("--")) ?? ".");

/** Score is next to the song's project, or installed for the whole computer. */
async function loadScorePackage() {
  const places = [process.cwd(), target];
  try {
    places.push(path.dirname(execFileSync("npm", ["root", "-g"], { encoding: "utf8" }).trim()));
  } catch {
    // Without npm, only the folders above are searched.
  }
  for (const place of places) {
    for (const from of [place, path.join(place, "node_modules")]) {
      try {
        const manifest = createRequire(path.join(from, "x.js")).resolve("@flipbook-md/score/package.json");
        const score = await import(pathToFileURL(path.join(path.dirname(manifest), "dist/index.js")).href);
        const [major, minor] = score.version.split(".").map(Number);
        if (major > 0 || minor >= 3) return score;
        throw new Error(`Flipbook Score ${score.version} is too old. Run: npm install -g @flipbook-md/score@latest`);
      } catch (error) {
        if (!["MODULE_NOT_FOUND", "ERR_MODULE_NOT_FOUND"].includes(error.code)) throw error;
      }
    }
  }
  throw new Error("Flipbook Score was not found. Install it with: npm install -g @flipbook-md/score@latest");
}

const NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const noteName = (pitch) => `${NAMES[pitch % 12]}${Math.floor(pitch / 12) - 1}`;
const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  major_pentatonic: [0, 2, 4, 7, 9],
  minor_pentatonic: [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10],
  whole_tone: [0, 2, 4, 6, 8, 10],
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
};
const RATE = 48_000;
const db = (value) => Math.round(200 * Math.log10(Math.max(value, 1e-6))) / 10;
const round = (value) => Math.round(value * 100) / 100;

/** How strong the sound is between two moments. */
function strength({ left, right }, from = 0, to = Infinity) {
  let sum = 0;
  const start = Math.floor(from * RATE);
  const end = Math.min(left.length, Math.floor(to * RATE));
  for (let i = start; i < end; i++) sum += left[i] ** 2 + right[i] ** 2;
  return Math.sqrt(sum / 2 / Math.max(1, end - start));
}

/** The strongest tenth of a second. An average would call short sounds, such as drums, quiet. */
function strongest(track) {
  let most = 0;
  for (let from = 0; from < track.left.length / RATE; from += 0.05) most = Math.max(most, strength(track, from, from + 0.1));
  return most;
}

/** The share of the energy that is low (under 200 Hz), middle, and high (over 4000 Hz). */
function balance({ left, right }) {
  const slow = 1 - Math.exp((-2 * Math.PI * 200) / RATE);
  const fast = 1 - Math.exp((-2 * Math.PI * 4000) / RATE);
  const state = [0, 0, 0, 0];
  const energy = [0, 0, 0];
  for (let i = 0; i < left.length; i++) {
    const value = (left[i] + right[i]) / 2;
    // Two gentle filters in a row for each border.
    state[0] += slow * (value - state[0]);
    state[1] += slow * (state[0] - state[1]);
    state[2] += fast * (value - state[2]);
    state[3] += fast * (state[2] - state[3]);
    energy[0] += state[1] ** 2;
    energy[1] += (state[3] - state[1]) ** 2;
    energy[2] += (value - state[3]) ** 2;
  }
  const all = energy.reduce((sum, value) => sum + value, 0) || 1;
  return energy.map((value) => Math.round((100 * value) / all));
}

async function measure() {
  const { loadScore, renderScore } = await loadScorePackage();
  const { score } = await loadScore(target);
  const track = await renderScore(score);
  const { beats, notes, duration } = track.timing;
  const starts = beats.filter(({ beat }) => beat === 0).map(({ time }) => time);
  const barOf = (time) => Math.max(0, starts.findLastIndex((start) => start <= time + 1e-6));
  const place = (time) => {
    const last = beats.findLast((beat) => beat.time <= time + 1e-6) ?? beats[0];
    return `bar ${last.bar + 1}, beat ${last.beat + 1}`;
  };
  // Drums have no clear note: noise, and sounds whose pitch falls by a formula. A wave is only vibrato.
  const isDrum = (part) => {
    const { kind, pitch } = score.sounds[part.sound];
    return kind === "noise" || (typeof pitch === "string" && !/\b(sin|cos)\b/.test(pitch));
  };
  const inScale = new Set(SCALES[score.scale.mode].map((step) => (step + score.scale.root) % 12));

  const parts = [];
  for (const part of score.parts) {
    const own = notes.filter((note) => note.part === part.id);
    const alone = await renderScore({ ...score, parts: score.parts.map((p) => ({ ...p, mute: p.id !== part.id })) });
    const bars = new Set(own.flatMap(({ time, duration: length }) => {
      const [first, last] = [barOf(time), barOf(time + Math.max(0, length - 0.01))];
      return Array.from({ length: last - first + 1 }, (_, i) => first + i);
    }));
    const pitches = own.map(({ pitch }) => pitch);
    const outside = isDrum(part) ? [] : [...new Set(pitches.filter((pitch) => !inScale.has(pitch % 12)))];
    parts.push({
      id: part.id,
      drum: isDrum(part),
      muted: Boolean(part.mute),
      notes: own.length,
      differentNotes: new Set(pitches).size,
      range: own.length ? [noteName(Math.min(...pitches)), noteName(Math.max(...pitches))] : null,
      outsideScale: outside.map(noteName),
      loudness: own.length ? db(strongest(alone)) : null,
      bars: starts.map((_, bar) => (bars.has(bar) ? "#" : ".")).join(""),
    });
  }

  // Two notes a half tone apart (also in other octaves) that sound together sound rough.
  const pitched = notes.filter(({ part }) => !parts.find(({ id }) => id === part).drum);
  const clashes = new Map();
  for (const [i, a] of pitched.entries()) {
    for (const b of pitched.slice(i + 1)) {
      if (b.time >= a.time + a.duration) break;
      const apart = Math.abs(a.pitch - b.pitch) % 12;
      const together = Math.min(a.time + a.duration, b.time + b.duration) - b.time;
      if (a.part === b.part || (apart !== 1 && apart !== 11) || together < 0.12) continue;
      const key = [a.part, b.part].sort().join(" + ");
      const found = clashes.get(key) ?? { parts: key, count: 0, first: `${place(b.time)}: ${noteName(a.pitch)} and ${noteName(b.pitch)}` };
      found.count++;
      clashes.set(key, found);
    }
  }

  const loudness = starts.map((start, bar) => db(strength(track, start, starts[bar + 1] ?? duration)));
  const [low, middle, high] = balance(track);
  const lastNote = Math.max(0, ...notes.map(({ time }) => time));
  let end = track.left.length - 1;
  while (end > 0 && Math.max(Math.abs(track.left[end]), Math.abs(track.right[end])) < 0.001) end--;
  return {
    duration,
    bars: starts.length,
    beats: beats.length,
    scale: `${noteName(score.scale.root)} ${score.scale.mode}`,
    parts,
    loudnessByBar: loudness,
    balance: { low, middle, high },
    clashes: [...clashes.values()].sort((a, b) => b.count - a.count),
    firstNote: round(Math.min(duration, ...notes.map(({ time }) => time))),
    lastNote: round(lastNote),
    lastNoteAt: place(lastNote),
    silenceAtEnd: round(duration - end / RATE),
    warnings: track.warnings.map(({ code, message, hint }) => ({ code, message, hint })),
    advice: [],
  };
}

/** Things that are often a mistake. A song may do them on purpose. */
function advise(song) {
  const { advice } = song;
  const playing = song.parts.filter(({ notes, muted }) => notes && !muted);
  const loudest = Math.max(...playing.map(({ loudness }) => loudness));
  for (const part of song.parts) {
    if (!part.notes && !part.muted) advice.push(`"${part.id}" plays no notes.`);
    if (part.outsideScale.length) advice.push(`"${part.id}" uses notes outside the scale: ${part.outsideScale.join(", ")}.`);
    if (part.notes && part.loudness < loudest - 24) advice.push(`"${part.id}" is ${Math.round(loudest - part.loudness)} dB below the loudest part, so it may not be heard.`);
    if (part.notes >= 24 && part.differentNotes === 1 && !part.drum) advice.push(`"${part.id}" plays one note all the time.`);
  }
  const changes = song.loudnessByBar.length > 8 && new Set(song.loudnessByBar.map((_, bar) => playing.map(({ bars }) => bars[bar]).join(""))).size;
  if (changes && changes < 3) advice.push("The same parts play almost all the time. Let some rest, so that the song has sections.");
  for (const { parts, count, first } of song.clashes) {
    if (count >= 3) advice.push(`${parts} clash ${count} times, first at ${first}.`);
  }
  if (song.balance.low > 85) advice.push("Almost all the energy is low. Small speakers will play little of it.");
  if (song.balance.high > 35) advice.push("Much of the energy is very high. It may sound sharp.");
  if (song.silenceAtEnd > 2) advice.push(`The last ${song.silenceAtEnd} seconds are silent.`);
  return song;
}

function show(song) {
  const width = Math.max(4, ...song.parts.map(({ id }) => id.length));
  const lines = [
    `${song.duration} s, ${song.bars} bars, ${song.beats} beats, ${song.scale}`,
    "",
    `${"part".padEnd(width)}  notes  range      loudness  bars`,
    ...song.parts.map((part) =>
      [
        part.id.padEnd(width),
        String(part.notes).padStart(5),
        (part.muted ? "muted" : part.drum ? "drum" : (part.range?.join("-") ?? "-")).padEnd(9),
        (part.loudness === null ? "-" : `${part.loudness.toFixed(1)} dB`).padStart(8),
        part.bars,
      ].join("  "),
    ),
    "",
    `Loudness of each bar (dB): ${song.loudnessByBar.map((value) => Math.round(value)).join(" ")}`,
    `Energy: ${song.balance.low}% low, ${song.balance.middle}% middle, ${song.balance.high}% high`,
    `First note at ${song.firstNote} s. Last note at ${song.lastNote} s (${song.lastNoteAt}). Silence at the end: ${song.silenceAtEnd} s`,
    "",
    ...song.warnings.map(({ code, message, hint }) => `Warning [${code}] ${message} ${hint}`),
    ...song.advice.map((text) => `Look at: ${text}`),
  ];
  if (!song.warnings.length && !song.advice.length) lines.push("Nothing stands out.");
  return lines.join("\n");
}

try {
  const song = advise(await measure());
  console.log(json ? JSON.stringify(song, null, 2) : show(song));
} catch (error) {
  console.error(error.issues ? error.message : `Could not measure the song: ${error.message}`);
  process.exitCode = 1;
}
