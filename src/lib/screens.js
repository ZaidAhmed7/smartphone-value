// The question the whole site answers. It is the heading of the start screen, and the answer
// screen repeats it with its answer.
export const TITLE = 'Are phones getting better, or just more expensive?';

// The screens of the site, in reading order. This one list drives the top bar, the Back and
// Next buttons, the links at the foot of each screen and the address (#part-2, #answer, …),
// so every screen is reached and left in the same way.
export const SCREENS = [
  { id: 'start', chip: 'Start', where: 'Start', back: 'the start', title: 'The start' },
  { id: 'part-1', part: 1, chip: 'Price', title: 'Do flagship phones cost more than they used to?' },
  { id: 'part-2', part: 2, chip: 'Value', title: 'Did you get more phone for the money?' },
  { id: 'part-3', part: 3, chip: 'Features', title: 'Which parts of the phone improved the most?' },
  { id: 'part-4', part: 4, chip: 'Upgrades', title: 'Is a new phone every year worth it?' },
  { id: 'answer', chip: 'Answer', where: 'The answer', back: 'the answer', title: 'Which phone should you buy?' },
  { id: 'explore', chip: 'Explore', where: 'Explore the data', back: 'Explore the data', title: 'Try your own years, brands and features' },
  { id: 'about', chip: 'About', where: 'About the data', back: 'About the data', title: 'Sources and methods' },
];
export const PARTS = SCREENS.filter((s) => s.part);
export const screenById = Object.fromEntries(SCREENS.map((s) => [s.id, s]));
export const isScreen = (id) => Object.hasOwn(screenById, id);

// "Part 2 of 4" for the four parts, the section's name for the rest.
export const whereOf = (s) => (s.part ? `Part ${s.part} of ${PARTS.length}` : s.where);
// The short name used on the Back and Next buttons in the top bar: "Part 2", "Answer".
export const shortOf = (s) => (s.part ? `Part ${s.part}` : s.chip);
// Where a Back button leads, in words: "Part 2: Value", "the start".
export const backOf = (s) => (s.part ? `Part ${s.part}: ${s.chip}` : s.back);
export const neighbours = (id) => {
  const i = SCREENS.findIndex((s) => s.id === id);
  return { cur: SCREENS[i], prev: i > 0 ? SCREENS[i - 1] : null, next: i >= 0 && i < SCREENS.length - 1 ? SCREENS[i + 1] : null };
};
