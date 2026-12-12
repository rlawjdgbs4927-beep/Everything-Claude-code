// Text helpers for Korean free-text lines: length, tokens and similarity.

const WORD_SPLIT = /[^0-9A-Za-z가-힣]+/;
const PARTICLES = ['에서', '으로', '이랑', '까지', '부터', '하고', '은', '는', '이', '가', '을', '를', '에', '도', '로', '와', '과', '랑', '만', '의'];
const STOPWORDS = new Set([
  '오늘', '내일', '어제', '그냥', '너무', '조금', '많이', '진짜', '계속', '그리고', '근데',
  '했다', '한다', '하기', '하지', '해서', '하는', '있다', '없다', '않았다', '못했다', '안했다',
]);

/**
 * @param {unknown} text
 * @returns {number} number of user-perceived characters after trimming
 */
export function charCount(text) {
  return typeof text === 'string' ? [...text.trim()].length : 0;
}

/**
 * @param {unknown} text
 * @returns {string} single-spaced, trimmed text ('' for non-strings)
 */
export function normalizeLine(text) {
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '';
}

function words(text) {
  return normalizeLine(text).toLowerCase().split(WORD_SPLIT).filter(Boolean);
}

function stripParticle(word) {
  const particle = PARTICLES.find((p) => word.endsWith(p) && word.length - p.length >= 2);
  return particle ? word.slice(0, -particle.length) : word;
}

/**
 * @param {unknown} text
 * @returns {string[]} meaningful words (particles stripped, stopwords and 1-char words removed)
 */
export function tokenize(text) {
  return words(text)
    .map(stripParticle)
    .filter((word) => [...word].length >= 2 && !STOPWORDS.has(word));
}

/**
 * @param {unknown} text
 * @returns {Set<string>} character bigrams inside each word
 */
export function bigrams(text) {
  const out = new Set();
  words(text).forEach((word) => {
    const chars = [...word];
    for (let i = 0; i < chars.length - 1; i += 1) out.add(chars[i] + chars[i + 1]);
  });
  return out;
}

/**
 * Dice coefficient on character bigrams. Robust to Korean particles and endings.
 * @param {unknown} a
 * @param {unknown} b
 * @returns {number} 0..1
 */
export function similarity(a, b) {
  const left = bigrams(a);
  const right = bigrams(b);
  if (left.size === 0 || right.size === 0) return 0;
  const shared = [...left].filter((gram) => right.has(gram)).length;
  return (2 * shared) / (left.size + right.size);
}
