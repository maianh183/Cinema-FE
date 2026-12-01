import test from 'node:test';
import assert from 'node:assert/strict';
import { mediaUrl } from '../src/lib/media.js';
test('avatar URLs respect the upload origin and reject executable URLs', () => {
  assert.equal(
    mediaUrl('/uploads/avatars/a.png', 'https://api.test/api', 'https://customer.test'),
    'https://api.test/uploads/avatars/a.png',
  );
  assert.equal(
    mediaUrl('https://cdn.test/a.png', '/api', 'https://customer.test'),
    'https://cdn.test/a.png',
  );
  assert.equal(mediaUrl('javascript:alert(1)', '/api', 'https://customer.test'), '');
});
