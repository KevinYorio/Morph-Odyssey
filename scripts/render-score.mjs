import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const instruments = {
  piano: 0, celesta: 8, bells: 10, vibes: 11, marimba: 12, dulcimer: 15, pizz: 45, harp: 46,
  strings: 48, slowStrings: 49, choir: 52, horn: 60, trumpet: 56, clarinet: 71, flute: 73,
  square: 80, saw: 81, pad: 89, shimmer: 98, bass: 42, synthBass: 38, oud: 104,
};
const Am = [0, 3, 7, 10], F = [8, 4, 7, 11], C = [3, 4, 7, 11], G = [10, 4, 7, 14];
const Dm = [5, 3, 7, 12], E = [7, 4, 7, 10], Bb = [1, 4, 7, 10], Cm = [3, 3, 7, 10];
const minor = [Am, F, C, G, Am, Dm, F, E];
const open = [C, G, Am, F, C, Dm, F, G];
const dark = [Am, Bb, Am, Cm, Dm, Am, Bb, E];
const drift = [Dm, F, C, G, Am, G, F, E];

// Three values per note: onset in beats, pitch relative to the tonic, length in beats.
const journey = [[0,7,1.5],[1.5,10,.5],[2,12,1],[3.25,15,.55],[4,14,1.6],[6,12,.7],[7,7,.7],
  [8,10,1.25],[9.5,12,.45],[10,19,1.2],[11.5,17,.4],[12,15,.7],[13,14,.8],[14,12,1.65]];
const stars = [[.5,19,1.35],[2.5,16,.65],[3.4,14,.5],[4,12,2],[6.5,14,1],[8,19,1.4],[10,21,.6],
  [11,24,.8],[12,23,1],[13.5,19,.65],[14.5,16,1.25]];
const chase = [[0,12,.3],[.75,12,.45],[1.5,15,.45],[2,19,.7],[3,17,.4],[3.5,14,.4],[4.5,12,.65],
  [6,7,.7],[7,10,.6],[8,12,.45],[8.75,15,.5],[9.5,19,.45],[10,22,.7],[11,19,.35],[12,17,.8],
  [13.25,15,.45],[14,14,.45],[14.75,12,1]];
const ember = [[0,0,1.25],[1.75,7,.5],[2.5,8,.7],[4,3,1.65],[6,1,.7],[7.5,0,.45],[8.5,7,1.15],
  [10,12,1.45],[12,13,.8],[13,10,1.25],[15,7,.7]];
const currents = [[.5,7,.9],[1.75,12,.8],[3,14,.65],[4,15,1.45],[6,19,.9],[7.5,17,.4],[8,14,1.45],
  [10,12,.8],[11.5,10,.4],[12.5,7,1.4],[14.5,10,1.25]];

const cue = (title, bpm, key, harmony, melody, lead, bed, pluck, counter, groove, register = 0) =>
  ({ title, bpm, key, harmony, melody, lead, bed, pluck, counter, groove, register });
const score = {
  menu: cue('Carta al hogar', 86, 50, minor, journey, 'piano', 'slowStrings', 'harp', 'horn', 'cinema'),
  w01: cue('Raíces que respiran', 106, 50, minor, journey, 'flute', 'strings', 'harp', 'clarinet', 'cinema'),
  w02: cue('Micelio', 112, 48, drift, currents, 'marimba', 'pizz', 'dulcimer', 'clarinet', 'tribal', 2),
  w03: cue('Voces de cuarzo', 98, 49, open, stars, 'celesta', 'choir', 'vibes', 'flute', 'cinema', -2),
  w04: cue('Nombres en la piedra', 103, 46, dark, ember, 'horn', 'strings', 'pizz', 'trumpet', 'march', 4),
  w05: cue('El agua bajo el musgo', 92, 51, drift, currents, 'clarinet', 'slowStrings', 'harp', 'flute', 'tribal'),
  w06: cue('A favor del viento', 116, 52, open, journey, 'horn', 'strings', 'piano', 'flute', 'march', 2),
  w07: cue('El dosel despierta', 122, 48, minor, chase, 'marimba', 'pizz', 'harp', 'flute', 'tribal', -2),
  w08: cue('Pasos sobre neón', 128, 45, dark, chase, 'saw', 'pad', 'square', 'vibes', 'club'),
  w09: cue('La brújula de arena', 112, 47, dark, ember, 'oud', 'strings', 'dulcimer', 'clarinet', 'tribal', 6),
  w10: cue('El pulso bajo el hielo', 83, 51, open, stars, 'bells', 'slowStrings', 'celesta', 'choir', 'cinema', -4),
  w11: cue('Clamor de obsidiana', 124, 43, dark, ember, 'horn', 'strings', 'piano', 'trumpet', 'march', 8),
  w12: cue('Por el ojo de la tormenta', 138, 49, drift, chase, 'trumpet', 'strings', 'square', 'horn', 'break', -2),
  w13: cue('Dos polos', 133, 46, dark, currents, 'square', 'pad', 'saw', 'vibes', 'club', 6),
  w14: cue('Fuga de Aurora', 147, 47, open, chase, 'saw', 'strings', 'celesta', 'horn', 'break', 1),
  w15: cue('Un corazón enorme', 96, 45, drift, ember, 'bass', 'choir', 'marimba', 'horn', 'march', 8),
  w16: cue('Vetas encendidas', 120, 42, dark, chase, 'horn', 'pad', 'pizz', 'saw', 'break', 2),
  w17: cue('Canto de la fosa', 87, 50, open, currents, 'vibes', 'choir', 'harp', 'flute', 'cinema', 4),
  w18: cue('Vértigo sin suelo', 126, 49, drift, stars, 'celesta', 'pad', 'square', 'saw', 'club', -2),
  w19: cue('Lo que llevamos a casa', 112, 50, [...minor, ...open], journey, 'flute', 'strings', 'piano', 'horn', 'march', 2),
};

const ppq = 480;
const bars = 16;
const loopBeats = bars * 4;
const midiHeader = Buffer.from([77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, ppq >> 8, ppq & 255]);
const [synth, soundFont, encoder] = process.argv.slice(2);
if (!synth || !soundFont || !encoder) throw new Error('Uso: node scripts/render-score.mjs <fluidsynth> <banco.sf2> <ffmpeg>');
const work = 'node_modules/.morph-tools/render';
const output = 'src/audio/music';
mkdirSync(work, { recursive: true });
mkdirSync(output, { recursive: true });

function vlq(number) {
  const bytes = [number & 127];
  for (number >>= 7; number; number >>= 7) bytes.unshift((number & 127) | 128);
  return bytes;
}

function compose(part) {
  const events = [];
  const write = (beat, bytes) => events.push({ tick: Math.round(beat * ppq), bytes });
  const tempo = Math.round(60_000_000 / part.bpm);
  write(0, [255, 81, 3, tempo >> 16, tempo >> 8 & 255, tempo & 255]);
  const label = Buffer.from(part.title, 'utf8');
  write(0, [255, 3, label.length, ...label]);
  const electronic = ['club', 'break'].includes(part.groove);
  const tracks = [
    [0, part.lead, 96, 39, 37], [1, part.bed, 83, 79, 52], [2, part.pluck, 79, 91, 49],
    [3, electronic ? 'synthBass' : 'bass', 93, 64, 16], [4, part.counter, 75, 96, 39],
    [5, electronic ? 'shimmer' : 'slowStrings', 66, 32, 61], [9, null, 88, 64, 19],
  ];
  for (const [channel, program, volume, pan, room] of tracks) {
    if (program) write(0, [192 + channel, instruments[program]]);
    for (const [control, value] of [[7, volume], [10, pan], [91, room], [93, channel === 1 || channel === 5 ? 35 : 0]]) write(0, [176 + channel, control, value]);
  }
  const note = (channel, beat, pitch, length, velocity) => {
    if (pitch < 0 || pitch > 127) throw new RangeError('MIDI note ' + pitch);
    write(beat, [144 + channel, pitch, Math.min(126, velocity)]);
    write(beat + length, [128 + channel, pitch, 0]);
  };
  for (let repeat = 0; repeat < 2; repeat++) {
    for (let bar = 0; bar < bars; bar++) {
      const base = repeat * loopBeats + bar * 4;
      const chorus = bar >= 8;
      const build = bar % 8 >= 4;
      const [root, third, fifth, seventh] = part.harmony[bar % part.harmony.length];
      const chord = [root, root + third, root + fifth, root + seventh];
      const fundamental = part.key + root;
      const barWithinPhrase = bar % 4;
      const shape = [0, 2, 4, -2][Math.floor(bar / 4)];
      let notes = part.melody.filter(([beat]) => Math.floor(beat / 4) === barWithinPhrase);
      if (bar === 7 || bar === 15) notes = [[12, 7, 1], [13.5, 11, .45], [14, 12, 1.8]];
      for (const [beat, pitch, length] of notes) {
        const degree = pitch % 12;
        const adjusted = degree === 3 || degree === 4 ? pitch + third - degree : pitch;
        let melodyPitch = part.key + part.register + adjusted + shape;
        if (beat % 2 === 0) {
          const chordClasses = chord.map((offset) => (part.key + offset) % 12);
          const neighbor = [0, 1, -1, 2, -2].find((offset) => chordClasses.includes((melodyPitch + offset) % 12));
          melodyPitch += neighbor ?? 0;
        }
        note(0, base + beat % 4 + .017, melodyPitch, length,
          (chorus ? 91 : 78) + (Math.floor(beat * 4) % 4 === 0 ? 7 : 0));
      }
      chord.slice(0, 3).forEach((pitch, index) => note(1, base + .025 * index, part.key + pitch + (bar % 2 === index ? 12 : 0),
        3.78 - .06 * index, (chorus ? 71 : 54) - index * 3));
      if (build) {
        note(4, base + .53, part.key + chord[2] + (chorus ? 12 : 0), 1.25, 65 + (chorus ? 10 : 0));
        note(4, base + 2.54, part.key + chord[1] + (chorus ? 12 : 0), 1.15, 62);
      }
      if (chorus || bar === 3) note(5, base + .07, part.key + chord[3] + 12, 3.72, 57);
      const arp = electronic ? [0, 2, 1, 2, 0, 3, 2, 1] : [0, 1, 2, 0, 3, 2, 1, 2];
      for (let i = 0; i < arp.length; i++) {
        if (!chorus && i === 6) continue;
        const accent = i % 2 === 0;
        const swing = part.groove === 'tribal' && !accent ? .062 : .017;
        note(2, base + i / 2 + swing, part.key + chord[arp[i]] + (i % 4 === 3 ? 24 : 12), electronic ? .23 : .4,
          (accent ? 71 : 57) + (chorus ? 5 : 0));
      }
      const bassPulses = electronic ? [[0,0,.6],[.75,0,.5],[1.5,7,.4],[2,0,.6],[2.75,12,.42],[3.5,7,.37]]
        : [[0,0,1.54],[1.75,7,.65],[2.5,0,.86],[3.5,7,.36]];
      for (const [onset, offset, duration] of bassPulses) note(3, base + onset, fundamental - 12 + offset, duration, chorus ? 87 : 76);
      const drum = (beat, pitch, velocity) => note(9, base + beat, pitch, .1, velocity);
      if (part.groove === 'cinema') {
        drum(0, 36, 72);
        drum(2, 36, chorus ? 80 : 65);
        if (chorus || bar % 2 === 1) drum(2.5, 45, 61);
        if (bar % 4 === 3) drum(3, 49, 59);
      } else if (part.groove === 'tribal') {
        drum(0, 36, 82); drum(2.5, 36, 72);
        for (const beat of [.5, 1.25, 2, 2.75, 3.5]) drum(beat, beat % 1 ? 64 : 63, 64 + beat * 4);
      } else {
        const kicks = part.groove === 'club' ? [0, 1, 2, 3] : part.groove === 'break' ? [0, 1.5, 2.75] : [0, 2, 3.5];
        kicks.forEach((beat) => drum(beat, 36, chorus ? 108 : 91));
        drum(1, 38, 89); drum(3, 38, 94);
        for (let i = 0; i < 8; i++) drum(i / 2 + .013, i === 7 && build ? 46 : 42, i % 2 === 0 ? 57 : 72);
        if (chorus && bar % 4 === 0) drum(0, 49, 80);
      }
      if (build && bar % 4 === 3) [2.75, 3, 3.25, 3.5, 3.75].forEach((beat, i) => drum(beat, i > 2 ? 45 : 47, 59 + i * 7));
    }
  }
  write(loopBeats * 2 + .1, [255, 47, 0]);
  events.sort((a, b) => a.tick - b.tick);
  let previous = 0;
  const bytes = events.flatMap(({ tick, bytes }) => {
    const delta = vlq(tick - previous);
    previous = tick;
    return [...delta, ...bytes];
  });
  const track = Buffer.alloc(8);
  track.write('MTrk');
  track.writeUInt32BE(bytes.length, 4);
  return Buffer.concat([midiHeader, track, Buffer.from(bytes)]);
}

function run(executable, args) {
  const result = spawnSync(executable, args, { encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) throw new Error(String(result.error ?? '') + '\n' + result.stderr + '\n' + result.stdout);
}

const ids = process.argv.length > 5 ? process.argv.slice(5) : Object.keys(score);
for (const id of ids) {
  const part = score[id];
  if (!part) throw new Error('Tema desconocido: ' + id);
  const midi = join(work, id + '.mid');
  const wav = join(work, id + '.wav');
  const seconds = loopBeats * 60 / part.bpm;
  writeFileSync(midi, compose(part));
  run(synth, ['-ni', '-g', '.78', '-r', '48000', '-F', wav, soundFont, midi]);
  run(encoder, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-ss', seconds.toFixed(6),
    '-t', seconds.toFixed(6), '-af', 'acompressor=threshold=0.24:ratio=2:attack=18:release=180:makeup=1.45,alimiter=limit=0.86:level=false',
    '-c:a', 'libopus', '-b:a', '80k', '-vbr', 'on', join(output, id + '.ogg')]);
  console.log(id + ' · ' + part.title + ' · ' + seconds.toFixed(1) + ' s');
}
