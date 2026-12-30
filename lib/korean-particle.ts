/** Does the last sound of the word end in a consonant? "룸" yes, "카테고리" no, "T1" (일) yes, "T2" (이) no. */
function endsInConsonant(word: string) {
  const last = word.trim().at(-1) ?? "";
  const code = last.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  return /[013678lmnr]/i.test(last);
}

const PAIRS = { 을: ["을", "를"], 은: ["은", "는"], 이: ["이", "가"], 과: ["과", "와"] } as const;

/** The word with its matching particle: josa("카테고리", "을") → "카테고리를". */
export function josa(word: string, particle: keyof typeof PAIRS) {
  return `${word}${PAIRS[particle][endsInConsonant(word) ? 0 : 1]}`;
}
