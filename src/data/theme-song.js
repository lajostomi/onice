// The title theme: a fast, bouncy arcade tune, "clock in and go". Original, written for OnIce.
// 16 bars; each bar is 8 eighth notes. engine/sound.js plays it with drums and a pumping bass.
//   chord  the notes of the off-beat stabs (low to high)
//   bass   the bass note (it hops between this and the octave above)
//   tune   8 steps: a note, '-' to let it ring, or '.' for a gap

export const TEMPO = 152;     // beats per minute

const C = ['C4', 'E4', 'G4'], F = ['A3', 'C4', 'F4'], G = ['B3', 'D4', 'G4'], Am = ['A3', 'C4', 'E4'], D7 = ['C4', 'D4', 'A4'];

export const BARS = [
  // A: the hook
  { chord: C,  bass: 'C2', tune: ['C5', 'C5', '.', 'E5', 'G5', '.', 'A5', 'G5'] },
  { chord: C,  bass: 'C2', tune: ['.', 'E5', 'G5', '.', 'C6', '-', '.', '.'] },
  { chord: F,  bass: 'F2', tune: ['A5', 'A5', '.', 'C6', 'A5', '.', 'F5', 'A5'] },
  { chord: G,  bass: 'G2', tune: ['G5', '.', 'D5', '.', 'G5', 'A5', 'B5', '.'] },
  { chord: C,  bass: 'C2', tune: ['C6', 'C6', '.', 'G5', 'E5', '.', 'G5', 'C6'] },
  { chord: Am, bass: 'A2', tune: ['A5', '.', 'E5', '.', 'A5', 'C6', 'B5', 'A5'] },
  { chord: F,  bass: 'F2', tune: ['F5', '.', 'A5', '.', 'C6', '.', 'A5', '.'] },
  { chord: G,  bass: 'G2', tune: ['B5', '.', 'B5', '.', 'D6', '-', '.', '.'] },
  // B: deadline!
  { chord: Am, bass: 'A2', tune: ['E6', '-', 'D6', 'C6', '.', 'A5', '.', 'C6'] },
  { chord: F,  bass: 'F2', tune: ['C6', '-', 'A5', 'F5', '.', 'A5', 'C6', '.'] },
  { chord: C,  bass: 'C2', tune: ['E6', '-', 'D6', 'C6', '.', 'G5', '.', 'C6'] },
  { chord: G,  bass: 'G2', tune: ['D6', 'D6', '.', 'B5', 'G5', '.', 'B5', 'D6'] },
  { chord: Am, bass: 'A2', tune: ['E6', '.', 'E6', '.', 'C6', 'E6', 'A6', '.'] },
  { chord: F,  bass: 'F2', tune: ['F6', '.', 'E6', '.', 'C6', '.', 'A5', '.'] },
  { chord: D7, bass: 'D2', tune: ['D6', '.', 'A5', '.', 'C6', '.', 'D6', '.'] },
  { chord: G,  bass: 'G2', tune: ['G5', 'A5', 'B5', 'C6', 'D6', 'E6', 'F6', 'G6'] },   // the run back to the top
];
