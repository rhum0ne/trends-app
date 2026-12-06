// Titre affiché avec sa casse normale (« GTA VI », « Fortnite », « Spotify Wrapped »).
// `title` est stocké en minuscules (CLAUDE.md § 6) et l'API v1 le sert tel quel ; le site reprend la casse
// des mots de `topic`, le nom court du sujet écrit normalement par l'analyse.

const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Mots de `topic`, indexés par leur forme sans accents ni casse. */
function topicWords(topic: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const w of topic.split(/[\s,:;/()–—-]+/u)) {
    const word = w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
    if (word && !out.has(fold(word))) out.set(fold(word), word);
  }
  return out;
}

const isUpper = (w: string) => w !== w.toLowerCase() && w[0] === w[0].toUpperCase();

/**
 * Remet la casse de `topic` sur chaque mot de `title`. Un mot absent de `topic` prend une majuscule
 * si la plupart des mots retrouvés en ont une (« arsenal man city » → « Arsenal Man City »),
 * et le premier mot en prend toujours une.
 */
export function displayTitle(title: string, topic: string): string {
  const words = topicWords(topic);
  const parts = title.split(/(\s+)/);
  const found = parts.filter((p) => p.trim()).map((p) => words.get(fold(p)));
  const matched = found.filter((w): w is string => Boolean(w));
  const mostlyUpper = matched.length > 0 && matched.filter(isUpper).length * 2 >= matched.length;
  let i = 0;
  return parts
    .map((p) => {
      if (!p.trim()) return p;
      const idx = i++;
      // Mot de topic retrouvé : sa casse, mais les lettres du titre (accents compris) si elles diffèrent
      const known = found[idx];
      const word = known && fold(known) === fold(p) && known.length === p.length ? known : p;
      const cap = idx === 0 || (!known && mostlyUpper);
      return cap && /^\p{Ll}/u.test(word) ? word[0].toUpperCase() + word.slice(1) : word;
    })
    .join("");
}
