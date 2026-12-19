import { describe, expect, it } from 'vitest';
import { GAME_URL } from '../src/game/config';
import { shareText, whatsappUrl } from '../src/share';

describe('shareText', () => {
  it('describes a work run with its score and day', () => {
    const text = shareText({ mode: 'kerja', score: 1020, day: 'Jumat' });
    expect(text).toContain('1.020');
    expect(text).toContain('Jumat');
    expect(text).toContain(GAME_URL);
  });

  it('describes a practice run with its accuracy', () => {
    expect(shareText({ mode: 'latihan', accuracy: 92, filed: 23 })).toContain('92%');
  });
});

describe('whatsappUrl', () => {
  it('carries only the encoded text, with no phone number', () => {
    const url = whatsappUrl('Skor 10 & mantap');
    expect(url).toBe('https://wa.me/?text=Skor%2010%20%26%20mantap');
  });
});
