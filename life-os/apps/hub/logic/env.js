// Where the app is running. In-app browsers (KakaoTalk, Instagram, ...) keep their own
// storage, separate from Safari/Chrome, and may wipe it: every record would "disappear".
// Same check as apps/body/logic/env.js — candidate for shared/ (SPEC 11).

const IN_APP = [
  [/KAKAOTALK/i, '카카오톡'],
  [/NAVER\(inapp/i, '네이버'],
  [/Instagram/i, '인스타그램'],
  [/FBAN|FBAV/i, '페이스북'],
  [/\bLine\//i, '라인'],
  [/; wv\)/i, '앱 안 브라우저'], // Android WebView
];

/**
 * @param {string} userAgent
 * @returns {string|null} Korean name of the in-app browser, null for a regular browser
 */
export function inAppBrowserName(userAgent) {
  const hit = IN_APP.find(([pattern]) => pattern.test(userAgent ?? ''));
  return hit ? hit[1] : null;
}
