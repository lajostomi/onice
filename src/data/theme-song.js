// The title theme: a warm, unhurried "good morning, office" tune. Original, written for OnIce.
// 16 bars in C major; each bar is 8 eighth notes. engine/sound.js plays it.
//   chord  the notes of the pad and the plucked arpeggio (low to high)
//   bass   the bass note (it also plays the fifth above, halfway through the bar)
//   tune   8 steps: a note, or '-' for "let it ring"

export const TEMPO = 96;      // beats per minute

export const BARS = [
  // A: hello
  { chord: ['C4', 'E4', 'G4'], bass: 'C3', tune: ['E5', '-', 'G5', '-', 'C6', '-', 'G5', '-'] },
  { chord: ['B3', 'D4', 'G4'], bass: 'B2', tune: ['A5', '-', 'G5', '-', 'D5', '-', '-', '-'] },
  { chord: ['C4', 'E4', 'A4'], bass: 'A2', tune: ['C5', '-', 'E5', '-', 'A5', '-', 'G5', '-'] },
  { chord: ['C4', 'F4', 'A4'], bass: 'F2', tune: ['F5', '-', 'E5', 'D5', 'E5', '-', '-', '-'] },
  { chord: ['C4', 'E4', 'G4'], bass: 'C3', tune: ['E5', '-', 'G5', '-', 'C6', '-', 'D6', '-'] },
  { chord: ['C4', 'E4', 'A4'], bass: 'A2', tune: ['E6', '-', 'D6', 'C6', 'A5', '-', '-', '-'] },
  { chord: ['D4', 'F4', 'A4'], bass: 'D3', tune: ['F5', '-', 'A5', '-', 'G5', '-', 'B4', '-'] },
  { chord: ['C4', 'E4', 'G4'], bass: 'C3', tune: ['C5', '-', '-', '-', '-', '-', 'G4', '-'] },
  // B: the coffee kicks in
  { chord: ['C4', 'F4', 'A4'], bass: 'F2', tune: ['A5', '-', 'A5', 'G5', 'F5', '-', 'C5', '-'] },
  { chord: ['B3', 'D4', 'G4'], bass: 'G2', tune: ['B5', '-', 'B5', 'A5', 'G5', '-', 'D5', '-'] },
  { chord: ['B3', 'E4', 'G4'], bass: 'E3', tune: ['G5', '-', 'B5', '-', 'E6', '-', 'D6', '-'] },
  { chord: ['C4', 'E4', 'A4'], bass: 'A2', tune: ['C6', '-', '-', 'B5', 'A5', '-', '-', '-'] },
  { chord: ['C4', 'F4', 'A4'], bass: 'F2', tune: ['F5', '-', 'A5', '-', 'C6', '-', 'A5', '-'] },
  { chord: ['B3', 'D4', 'G4'], bass: 'G2', tune: ['G5', '-', 'B5', '-', 'D6', '-', 'B5', '-'] },
  { chord: ['C4', 'E4', 'G4'], bass: 'C3', tune: ['C6', '-', 'G5', '-', 'E5', '-', 'C5', '-'] },
  { chord: ['B3', 'F4', 'G4'], bass: 'G2', tune: ['D5', '-', 'E5', '-', 'D5', '-', 'G4', '-'] },
];
