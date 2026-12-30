'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const I18N = require('../i18n.js');

const EXPECTED_LANGS = ['zh', 'en', 'ja'];

test('I18N exposes expected languages', () => {
  assert.deepEqual(I18N.LANGS, EXPECTED_LANGS);
  for (const lang of EXPECTED_LANGS) {
    assert.ok(I18N.UI[lang], `missing UI table for ${lang}`);
  }
});

test('I18N.UI has identical top-level key sets and value types across zh, en, and ja', () => {
  const zhKeys = Object.keys(I18N.UI.zh).sort();
  assert.ok(zhKeys.length > 0, 'UI.zh should not be empty');

  for (const lang of ['en', 'ja']) {
    const keys = Object.keys(I18N.UI[lang]).sort();
    assert.deepEqual(
      keys,
      zhKeys,
      `UI.${lang} keys differ from UI.zh`,
    );

    for (const key of zhKeys) {
      assert.equal(
        typeof I18N.UI[lang][key],
        typeof I18N.UI.zh[key],
        `type mismatch for UI.${lang}.${key}`,
      );
    }
  }
});

test('I18N.UI nested dictionaries have identical key sets across zh, en, and ja', () => {
  const nestedKeys = Object.keys(I18N.UI.zh).filter(
    key => typeof I18N.UI.zh[key] === 'object' && I18N.UI.zh[key] !== null,
  );
  assert.ok(nestedKeys.length > 0, 'expected nested translation dictionaries');

  for (const key of nestedKeys) {
    const baseSubKeys = Object.keys(I18N.UI.zh[key]).sort();
    for (const lang of ['en', 'ja']) {
      const subKeys = Object.keys(I18N.UI[lang][key]).sort();
      assert.deepEqual(
        subKeys,
        baseSubKeys,
        `UI.${lang}.${key} sub-keys differ from UI.zh.${key}`,
      );
    }
  }
});

test('I18N helpers translate known terms and fall back cleanly', () => {
  assert.equal(typeof I18N.t('home'), 'string');
  assert.ok(I18N.t('home').length > 0);
  assert.equal(typeof I18N.t('bands', 3), 'string');
  assert.equal(typeof I18N.tag('自赏'), 'string');
  assert.equal(I18N.tag('__unknown_tag__'), '__unknown_tag__');
  assert.equal(typeof I18N.region('英国 90 年代'), 'string');
  assert.equal(I18N.region('__unknown_region__'), '__unknown_region__');
  assert.equal(typeof I18N.reason('声音很像（前 5%）、自赏+梦幻流行'), 'string');
});
