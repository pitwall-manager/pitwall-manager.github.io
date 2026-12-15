/**
 * Wikimedia Commons 검색 결과 → 재생 목록 (순수).
 * 녹음 자체가 퍼블릭 도메인 / CC0 인 오디오만 고른다 (작곡만 PD 인 녹음은 제외).
 */
export interface CommonsPage {
  title: string;
  imageinfo?: {
    url: string;
    size: number;
    mime: string;
    duration?: number;
    extmetadata?: Record<string, { value: string }>;
  }[];
}

export interface CatalogItem {
  id: string;
  title: string;
  performer: string;
  license: 'CC0' | 'Public domain';
  url: string;
  commons: string;
  seconds: number;
}

const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function licenseOf(short: string): 'CC0' | 'Public domain' | null {
  const s = short.trim().toLowerCase();
  if (s.startsWith('cc0') || s.startsWith('cc-zero')) return 'CC0';
  if (s.startsWith('public domain') || s === 'pd' || s.startsWith('pd-') || s.startsWith('pd ')) return 'Public domain';
  return null;
}

/** 파일 이름 → 보기 좋은 곡 이름 */
export function cleanTitle(file: string, composer: RegExp): string {
  let t = file.replace(/^File:/, '').replace(/\.(ogg|oga|mp3|flac|wav|webm)$/i, '').replace(/_/g, ' ');
  t = t.replace(/\b(musopen|recording|audio|performed by.*|played by.*)\b/gi, ' ');
  t = t.replace(composer, ' ').replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/^[\s\-–—,.:(]+|[\s\-–—,.:)]+$/g, '').replace(/\s{2,}/g, ' ').trim();
  return t || file;
}

/** 연주자: Artist 필드에서 'Composer: …' 같은 부분은 빼고 */
export function performerOf(artist: string, composer: RegExp): string {
  const s = strip(artist);
  const m = s.match(/(?:perform(?:ed|er)?|played|pianist|연주)\s*(?:by)?\s*:?\s*([^;|]+)/i);
  const p = (m ? m[1] : s).replace(composer, '').replace(/composer\s*:?/gi, '').replace(/^[\s,;:/-]+|[\s,;:/-]+$/g, '').trim();
  return p.slice(0, 40);
}

export function toCatalog(pages: CommonsPage[], composer: RegExp, prefix: string): CatalogItem[] {
  const seen = new Set<string>();
  const out: CatalogItem[] = [];
  const has = new RegExp(composer.source, 'i'); // g 플래그 정규식의 test()는 상태가 남으므로 따로
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii) continue;
    if (!/^(audio\/(ogg|mpeg|mp3)|application\/ogg)/i.test(ii.mime)) continue; // MIDI, FLAC(너무 큼), 영상 제외
    if (!has.test(p.title)) continue;
    if (/\b(midi|synth|ringtone|excerpt|sample)\b|\.mid\b/i.test(p.title)) continue;
    const secs = Math.round(ii.duration ?? 0);
    if (secs < 50 || secs > 1200 || ii.size > 30_000_000) continue;
    const lic = licenseOf(strip(ii.extmetadata?.LicenseShortName?.value ?? ''));
    if (!lic) continue;
    const title = cleanTitle(p.title, composer);
    const key = title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `${prefix}-${p.title.replace(/[^a-z0-9]+/gi, '').slice(0, 40).toLowerCase()}`,
      title,
      performer: performerOf(ii.extmetadata?.Artist?.value ?? '', composer),
      license: lic,
      url: ii.url,
      commons: p.title.replace(/^File:/, '').replace(/ /g, '_'),
      seconds: secs,
    });
  }
  return out.sort((a, b) => a.title.localeCompare(b.title));
}
