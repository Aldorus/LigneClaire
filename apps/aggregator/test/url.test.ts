import { describe, expect, it } from 'vitest';
import { isHttpUrl } from '../src/connectors/types.js';

describe('isHttpUrl', () => {
  it('accepts absolute http(s) URLs', () => {
    expect(isHttpUrl('https://www.lapresse.ca/actualites/a.php')).toBe(true);
    expect(isHttpUrl('http://example.com')).toBe(true);
  });

  it('rejects script, data and relative URLs', () => {
    expect(isHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpUrl(' JavaScript:alert(1)')).toBe(false);
    expect(isHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isHttpUrl('/relative/path')).toBe(false);
    expect(isHttpUrl('')).toBe(false);
  });
});
