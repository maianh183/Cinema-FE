import { describe, expect, it } from 'vitest';
import { numericFields } from '../src/utils/formNumbers';
import { errorMessage } from '../src/utils/errorMessage';
import { mediaUrl } from '../src/utils/media';

describe('frontend form and response boundaries', () => {
  it('retains zero and distinguishes unfinished input from a valid number', () => {
    expect(numericFields({ price: '0', quantity: '12' }, ['price', 'quantity'])).toEqual({
      price: 0,
      quantity: 12,
    });
    for (const price of ['', ' ', undefined, null, 'abc'])
      expect(Number.isNaN(numericFields({ price }, ['price']).price)).toBe(true);
  });
  it('reads useful deletion errors but never shows SQL or stack traces', () => {
    for (const body of [
      { message: 'Phim đang có lịch chiếu.' },
      { error: 'Phim đang có lịch chiếu.' },
      { errors: { movie: ['Phim đang có lịch chiếu.'] } },
    ]) {
      expect(errorMessage({ response: { data: body } })).toBe('Phim đang có lịch chiếu.');
    }
    for (const message of [
      'SQLSTATE[23000] select',
      'PDOException: credentials',
      'Stack trace: /server/app.php:42',
    ]) {
      expect(errorMessage({ response: { data: { message } } }, 'Thử lại')).toBe('Thử lại');
    }
  });
  it('resolves upload paths against the API origin without adding /api', () => {
    expect(
      mediaUrl('/uploads/avatars/a.png', 'https://cinema.test/api', 'https://dashboard.test'),
    ).toBe('https://cinema.test/uploads/avatars/a.png');
    expect(mediaUrl('https://cdn.test/a.png', '/api', 'https://dashboard.test')).toBe(
      'https://cdn.test/a.png',
    );
    expect(mediaUrl('javascript:alert(1)', '/api', 'https://dashboard.test')).toBe('');
  });
});
