/**
 * 공부 음악 목록.
 * 전부 저작권이 없는 녹음만 넣는다 — 작곡뿐 아니라 '연주 녹음'도 퍼블릭 도메인/CC0 인 것.
 * Kimiko Ishizaka 의 Open Goldberg Variations / Open Well-Tempered Clavier 는 CC0 로 공개된 녹음
 * (출처: Wikimedia Commons). 파일은 public/music/ 에 AAC(m4a)로 변환해 둔다.
 */
export interface Track {
  id: string;
  title: string;
  composer: string;
  performer: string;
  license: 'CC0' | 'Public domain';
  /** 앱에 들어 있는 파일 (public 기준) — 없으면 Commons 에서 바로 재생 */
  file?: string;
  /** Wikimedia Commons 파일 이름 */
  commons: string;
  seconds: number;
}

const ISHIZAKA = 'Kimiko Ishizaka';
const BACH = 'J.S. 바흐';
const wtc = (n: number, key: string, ko: string, seconds: number): Track => ({
  id: `wtc1-p${n}`,
  title: `평균율 1권 전주곡 ${n}번 ${ko}`,
  composer: BACH,
  performer: ISHIZAKA,
  license: 'CC0',
  commons: `Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_${String(n * 2 - 1).padStart(2, '0')}_Prelude_No._${n}_in_${key},_BWV_${845 + n}.ogg`,
  seconds,
});

export const TRACKS: Track[] = [
  { id: 'goldberg-aria', title: '골드베르크 변주곡 · 아리아', composer: BACH, performer: ISHIZAKA, license: 'CC0', commons: 'Kimiko_Ishizaka_-_01_-_Aria.ogg', seconds: 300 },
  { ...wtc(1, 'C_major', 'C장조', 163), file: 'music/bach-wtc1-prelude1.m4a' },
  wtc(2, 'C_minor', 'c단조', 107),
  wtc(4, 'C-sharp_minor', 'c#단조', 178),
  wtc(5, 'D_major', 'D장조', 93),
  wtc(10, 'E_minor', 'e단조', 121),
  wtc(12, 'F_minor', 'f단조', 173),
  wtc(16, 'G_minor', 'g단조', 134),
  wtc(17, 'A-flat_major', 'A♭장조', 93),
  wtc(18, 'G-sharp_minor', 'g#단조', 122),
  wtc(19, 'A_major', 'A장조', 91),
  wtc(20, 'A_minor', 'a단조', 85),
  { id: 'goldberg-aria-da-capo', title: '골드베르크 변주곡 · 아리아 다 카포', composer: BACH, performer: ISHIZAKA, license: 'CC0', commons: 'Kimiko_Ishizaka_-_32_-_Aria_da_Capo_Fine.ogg', seconds: 170 },
];

export const commonsPage = (t: Track) => `https://commons.wikimedia.org/wiki/File:${t.commons}`;

/** upload.wikimedia.org 의 폴더 (파일 이름 md5 앞자리) — 미리 계산 */
const HASH_DIR: Record<string, string> = {
  'Kimiko_Ishizaka_-_01_-_Aria.ogg': 'e/e6',
  'Kimiko_Ishizaka_-_32_-_Aria_da_Capo_Fine.ogg': 'e/ee',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg': 'b/b6',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_03_Prelude_No._2_in_C_minor,_BWV_847.ogg': '4/4d',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_07_Prelude_No._4_in_C-sharp_minor,_BWV_849.ogg': 'f/f9',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_09_Prelude_No._5_in_D_major,_BWV_850.ogg': 'a/a0',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_19_Prelude_No._10_in_E_minor,_BWV_855.ogg': 'c/cb',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_23_Prelude_No._12_in_F_minor,_BWV_857.ogg': 'f/f3',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_31_Prelude_No._16_in_G_minor,_BWV_861.ogg': '1/19',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_33_Prelude_No._17_in_A-flat_major,_BWV_862.ogg': '8/86',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_35_Prelude_No._18_in_G-sharp_minor,_BWV_863.ogg': '5/5c',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_37_Prelude_No._19_in_A_major,_BWV_864.ogg': 'b/be',
  'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_39_Prelude_No._20_in_A_minor,_BWV_865.ogg': '9/9f',
};

/** 재생 주소: 앱 안 파일 → 원본 ogg → (ogg를 못 트는 사파리 등) Commons의 mp3 변환본 */
export function trackUrl(t: Track, base: string, canOgg: boolean): string {
  if (t.file) return new URL(t.file, base).href;
  const dir = HASH_DIR[t.commons];
  const name = encodeURIComponent(t.commons);
  return canOgg
    ? `https://upload.wikimedia.org/wikipedia/commons/${dir}/${name}`
    : `https://upload.wikimedia.org/wikipedia/commons/transcoded/${dir}/${name}/${name}.mp3`;
}
