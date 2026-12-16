import { describe, expect, it } from 'vitest';
import { licenseOf, toCatalog } from './catalog';

const page = (title: string, lic: string, extra: Partial<{ mime: string; duration: number; size: number; artist: string }> = {}) => ({
  title,
  imageinfo: [{
    url: `https://upload.wikimedia.org/wikipedia/commons/a/ab/${encodeURIComponent(title.slice(5))}`,
    size: extra.size ?? 3_000_000,
    mime: extra.mime ?? 'application/ogg',
    duration: extra.duration ?? 240,
    extmetadata: { LicenseShortName: { value: lic }, Artist: { value: extra.artist ?? 'Composer: Frédéric Chopin; Performed by: Jane Doe' } },
  }],
});

describe('Commons 카탈로그', () => {
  it('라이선스 판별', () => {
    expect(licenseOf('CC0')).toBe('CC0');
    expect(licenseOf('Public domain')).toBe('Public domain');
    expect(licenseOf('CC BY-SA 3.0')).toBeNull();
  });
  it('PD/CC0 오디오만, 미디·짧은 파일 제외, 이름 정리', () => {
    const list = toCatalog([
      page('File:Frederic Chopin - Nocturne Op. 9 No. 2.ogg', 'Public domain'),
      page('File:Chopin - Waltz Op. 64 No. 1.ogg', 'CC BY-SA 4.0'),
      page('File:Chopin Prelude 4.mid', 'Public domain', { mime: 'audio/midi' }),
      page('File:Chopin short.ogg', 'CC0', { duration: 10 }),
      page('File:Debussy - Clair de lune.ogg', 'CC0'),
      page('File:Chopin - Prelude op. 28 no. 4 (Musopen).ogg', 'Public domain'),
    ], /fr[ée]d[ée]ric\s+|chopin/gi, 'chopin');
    expect(list.map((x) => x.title)).toEqual(['Nocturne Op. 9 No. 2', 'Prelude op. 28 no. 4']);
    expect(list[0].performer).toBe('Jane Doe');
    expect(list[0].license).toBe('Public domain');
  });
});
