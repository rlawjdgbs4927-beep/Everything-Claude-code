import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inAppBrowserName } from './env.js';

test('inAppBrowserName spots in-app browsers', () => {
  assert.equal(inAppBrowserName('Mozilla/5.0 (iPhone) KAKAOTALK 10.4.5'), '카카오톡');
  assert.equal(inAppBrowserName('Mozilla/5.0 (Linux; Android 14; wv) Chrome'), '앱 안 브라우저');
  assert.equal(inAppBrowserName('Mozilla/5.0 (iPhone) Safari/604.1'), null);
  assert.equal(inAppBrowserName(undefined), null);
});
