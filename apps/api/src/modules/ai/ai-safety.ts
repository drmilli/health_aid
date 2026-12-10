/**
 * Server-side safeguards that run before any text reaches the model.
 *
 * - Red-flag detection: the server never relies on the client to spot emergencies. A match routes
 *   the user to the approved emergency instructions and the model is not called at all.
 * - Minimisation: contact details and identifiers are removed from the question before it is sent.
 * - Candidate ranking: the model only sees a bounded shortlist, chosen from the whole catalogue.
 *
 * The red-flag list is a conservative starting set for clinical review (ENGINEERING.md section 9).
 * It errs towards false positives; it is not a triage tool and must be signed off before launch.
 */

const RED_FLAGS: readonly RegExp[] = [
  // Breathing and circulation
  /\b(can'?t|cannot|unable to|struggling to|hard to|difficulty|trouble) (breathe|breathing)\b/,
  /\bnot breathing\b/,
  /\bchoking\b/,
  /\bchest (pain|pressure|tightness)\b/,
  /\bheart attack\b/,
  /\b(severe|heavy|uncontrolled|won'?t stop) bleeding\b/,
  /\bbleeding (heavily|a lot|won'?t stop)\b/,
  /\bvomiting blood\b|\bcoughing (up )?blood\b/,
  // Neurological
  /\bstroke\b/,
  /\b(face|mouth) (is )?droop/,
  /\bslurred speech\b/,
  /\b(sudden|suddenly) (weakness|numbness|confus|can'?t (see|speak|talk|move))/,
  /\b(unconscious|unresponsive|passed out|fainted|collapsed|won'?t wake)\b/,
  /\b(seizure|seizing|convuls\w*|fitting)\b/,
  /\bworst headache\b/,
  // Injury, poisoning, allergy
  /\b(overdose|overdosed|poison|poisoned|swallowed (bleach|chemicals?|pills))\b/,
  /\banaphyla|\b(throat|tongue|lips?) (is |are )?swell/,
  /\b(severe|bad) (burn|burns)\b/,
  /\b(head injury|hit (my|his|her|their) head)\b/,
  /\b(broken|snapped) (neck|back)\b/,
  /\b(stab|stabbed|shot|gunshot)\b/,
  // Pregnancy and infants
  /\bpregnan\w*.*\b(bleeding|severe pain|waters? broke|no movement)\b/,
  /\b(baby|infant|newborn).*\b(not breathing|blue|limp|won'?t wake|fever)\b/,
  // Mental health crisis
  /\b(suicid\w*|kill (my ?self|myself)|end (my|it all) life|end it all|want to die|self[- ]?harm|hurt (my ?self|myself))\b/,
];

/** True when the text mentions a symptom that needs urgent, in-person help. */
export function hasRedFlag(text: string): boolean {
  const normal = text.toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, " ");
  return RED_FLAGS.some((pattern) => pattern.test(normal));
}

/** Removes contact details and identifiers. The model only needs the care need itself. */
export function minimise(text: string): string {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/https?:\/\/\S+/gi, "[link]")
    .replace(/(\+?\d[\d\s().-]{6,}\d)/g, "[number]")
    .replace(/\b\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\b/g, "[date]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

const STOP = new Set(
  "the and for with that this have has had was are were you your our from about into need want looking find book see get can could would should near some any who what when where which how doctor".split(
    " ",
  ),
);

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9']+/)
    .filter((w) => w.length >= 3 && !STOP.has(w));
}

/**
 * Picks at most `limit` candidates for the model from the full list. Items that share words with
 * the question come first; when nothing matches, one item per group (e.g. per specialty) is used
 * so every kind of care is still represented.
 */
export function shortlist<T>(
  question: string,
  items: readonly T[],
  text: (item: T) => string,
  group: (item: T) => string,
  limit = 40,
): T[] {
  const wanted = new Set(words(question));
  const scored = items.map((item, index) => {
    const have = words(text(item));
    let score = 0;
    for (const w of have)
      if (
        wanted.has(w) ||
        [...wanted].some((x) => x.length >= 5 && w.startsWith(x.slice(0, 5)))
      )
        score++;
    return { item, index, score };
  });
  const matched = scored
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const picked = matched.slice(0, limit).map((x) => x.item);
  if (picked.length >= limit) return picked;
  const seen = new Set(picked.map(group));
  const taken = new Set(picked);
  for (const { item } of scored) {
    if (picked.length >= limit) break;
    if (taken.has(item) || seen.has(group(item))) continue;
    seen.add(group(item));
    taken.add(item);
    picked.push(item);
  }
  return picked;
}
