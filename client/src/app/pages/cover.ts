const covers = ['teal', 'blue', 'coral', 'mustard', 'plum'] as const;

/** Notebooks on the same topic get the same cover; without a topic it follows the name. */
export function coverFor(book: { name: string; topic: string }): (typeof covers)[number] {
  const key = (book.topic || book.name).trim().toLowerCase();
  let hash = 0;
  for (const character of key) hash = (hash * 53 + character.codePointAt(0)!) >>> 0;
  return covers[hash % covers.length]!;
}
