import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inAppBrowserName } from './env.js';

test('detects Korean and social in-app browsers', () => {
  assert.equal(inAppBrowserName('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) AppleWebKit/605.1.15 KAKAOTALK 10.4.0'), '카카오톡');
  assert.equal(inAppBrowserName('Mozilla/5.0 (Linux; Android 14) NAVER(inapp; search; 1000; 12.0.0)'), '네이버');
  assert.equal(inAppBrowserName('Mozilla/5.0 (iPhone) Instagram 300.0'), '인스타그램');
  assert.equal(inAppBrowserName('Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/400.0]'), '페이스북');
  assert.equal(inAppBrowserName('Mozilla/5.0 (Linux; Android 14) Line/13.0'), '라인');
  assert.equal(inAppBrowserName('Mozilla/5.0 (Linux; Android 14; SM-S911N; wv) AppleWebKit/537.36 Version/4.0 Chrome/120'), '앱 안 브라우저');
});

test('regular browsers are not flagged', () => {
  assert.equal(inAppBrowserName('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1'), null);
  assert.equal(inAppBrowserName('Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 Chrome/120.0 Mobile Safari/537.36'), null);
  assert.equal(inAppBrowserName('Mozilla/5.0 (Linux; Android 14) SamsungBrowser/24.0 Chrome/117 Mobile Safari/537.36'), null);
  assert.equal(inAppBrowserName(''), null);
});
