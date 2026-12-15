// Korean particle helper for coach messages.

const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const JONG_COUNT = 28;
const RIEUL = 8; // ㄹ final: takes 로, not 으로

/**
 * Appends 으로/로 to a word: '푸시업' -> '푸시업으로', '스쿼트' -> '스쿼트로', '레그컬' -> '레그컬로'.
 * Words ending in parentheses or non-Hangul fall back to the last Hangul syllable before them.
 * @param {string} word
 * @returns {string}
 */
export function withRo(word) {
  const base = word.replace(/\s*\([^)]*\)\s*$/, '');
  const last = base.charCodeAt(base.length - 1);
  if (Number.isNaN(last) || last < HANGUL_START || last > HANGUL_END) return `${word}로`;
  const jong = (last - HANGUL_START) % JONG_COUNT;
  return `${word}${jong === 0 || jong === RIEUL ? '로' : '으로'}`;
}
