import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withRo } from './text.js';

test('withRo picks 으로 / 로 by the final consonant', () => {
  assert.equal(withRo('발 의자 푸시업'), '발 의자 푸시업으로');
  assert.equal(withRo('불가리안 스플릿 스쿼트'), '불가리안 스플릿 스쿼트로');
  assert.equal(withRo('한 발 슬라이드 레그컬'), '한 발 슬라이드 레그컬로');
  assert.equal(withRo('노르딕 컬 (천천히 내려가기)'), '노르딕 컬 (천천히 내려가기)로');
  assert.equal(withRo('친업 (손바닥 내 쪽)'), '친업 (손바닥 내 쪽)으로');
  assert.equal(withRo('PR'), 'PR로');
});
