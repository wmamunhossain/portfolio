const WORDS = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
];

/** 3 -> 'Three'; numbers above ten stay as digits. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}
