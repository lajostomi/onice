// Warm, slightly dry office humour. Fail lines are gentle and never mean.

export const successLines = [
  'Productivity unlocked.',
  'Nailed it.',
  'Smooth.',
  'Management is mildly impressed.',
  'Synergy achieved.',
  "That's going on the performance review.",
  'Look at you go.',
  'Another win for the team.',
  'Effortless.',
  'Quietly brilliant.',
  'Meeting adjourned.',
  'Great job. No notes.',
  'Deliverable delivered.',
  'Peak efficiency.',
  'Raise? Pending.',
  'Gold star.',
  'Done before lunch.',
  "Chef's kiss.",
  'Spreadsheet-level excellence.',
  'Absolutely satisfying.',
  'Would recommend.',
  'You make it look easy.',
  'Circle back? Never.',
  'Ticket closed.',
  'Right on schedule.',
];

export const failLines = [
  'That one got away.',
  'Coffee break incoming.',
  'Happens to the best of us.',
  'Nobody saw that. Probably.',
  'A learning opportunity.',
  'Spilled. Moving on.',
  'Try again, champ.',
  'Not your finest hour. The next one will be.',
  'The deadline was a suggestion.',
  'Calm. Breathe. Coffee.',
];

/** Mix per-game lines (when a game has them) with generic ones. */
export function pickMessage(kind, game, rng) {
  if (kind === 'fail') return rng.pick(failLines);
  const own = game?.successLines;
  if (own?.length && rng.chance(0.5)) return rng.pick(own);
  return rng.pick(successLines);
}
