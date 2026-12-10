import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateChangelog } from './check-changelog.mjs';

test('accepts a release entry, including an optional date', () => {
  for (const heading of ['## [0.1.0]', '## [0.1.0] - 2026-12-08']) {
    assert.doesNotThrow(() =>
      validateChangelog(`${heading}\n\n### Added\n\n- Search VK docs.\n`, '0.1.0'),
    );
  }
});

test('requires an entry for the exact package version', () => {
  for (const heading of ['## [Unreleased]', '## [0.1.1]', '## [0x1x0]']) {
    assert.throws(() => validateChangelog(`${heading}\n\n- Search VK docs.\n`, '0.1.0'));
  }
});

test('does not count changes from another release', () => {
  assert.throws(() =>
    validateChangelog('## [0.2.0]\n\n## [0.1.0]\n\n- Initial release.\n', '0.2.0'),
  );
});

test('rejects duplicate release entries', () => {
  assert.throws(() => validateChangelog('## [0.1.0]\n- One.\n\n## [0.1.0]\n- Two.\n', '0.1.0'));
});

test('rejects empty entries, comments and placeholders', () => {
  for (const body of [
    '',
    '### Added\n',
    '<!-- - Write changes here. -->',
    '-   ',
    '- TODO',
    '- TBD',
    '- ...',
  ]) {
    assert.throws(() => validateChangelog(`## [0.1.0]\n\n${body}\n`, '0.1.0'));
  }
  assert.throws(() => validateChangelog('<!-- ## [0.1.0]\n- Hidden entry.\n-->', '0.1.0'));
});
