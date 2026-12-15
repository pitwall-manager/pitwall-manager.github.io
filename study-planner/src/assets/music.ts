/**
 * 공부 음악 목록.
 * 작곡뿐 아니라 '연주 녹음'까지 저작권이 없는 것만 — Kimiko Ishizaka 의
 * Open Goldberg Variations / Open Well-Tempered Clavier (CC0, Wikimedia Commons).
 * 전주곡 1번만 앱에 들어 있고(public/music), 나머지는 처음 들을 때 Commons 에서 받아 저장.
 */
export type Album = 'goldberg' | 'wtc' | 'chopin' | 'debussy';

export const ALBUMS: Record<Album, { title: string; composer: string; performer: string; license: 'CC0' | 'Public domain' }> = {
  goldberg: { title: '골드베르크 변주곡 BWV 988', composer: 'J.S. 바흐', performer: 'Kimiko Ishizaka', license: 'CC0' },
  wtc: { title: '평균율 클라비어곡집 1권', composer: 'J.S. 바흐', performer: 'Kimiko Ishizaka', license: 'CC0' },
  chopin: { title: '쇼팽 피아노 소품', composer: 'F. 쇼팽', performer: '', license: 'Public domain' },
  debussy: { title: '드뷔시 피아노 소품', composer: 'C. 드뷔시', performer: '', license: 'Public domain' },
};

export interface Track {
  id: string;
  album: Album;
  title: string;
  /** Wikimedia Commons 파일 이름 */
  commons: string;
  /** upload.wikimedia.org 폴더 (파일 이름 md5 앞자리) */
  dir: string;
  /** 알면 적고, 모르면 0 (재생하면 실제 길이로 표시) */
  seconds: number;
  /** 앱에 들어 있는 파일 (public 기준) */
  file?: string;
  /** Commons 원본 주소 (앱이 찾아온 곡) */
  url?: string;
  /** 앨범과 다르면 곡마다 */
  performer?: string;
  license?: 'CC0' | 'Public domain';
}

export const TRACKS: Track[] = [
  { id: 'goldberg-aria', album: 'goldberg', title: '아리아', commons: 'Kimiko_Ishizaka_-_01_-_Aria.ogg', dir: 'e/e6', seconds: 300 },
  { id: 'goldberg-v1', album: 'goldberg', title: '변주 1', commons: 'Kimiko_Ishizaka_-_02_-_Variatio_1_a_1_Clav.ogg', dir: '2/20', seconds: 0 },
  { id: 'goldberg-v2', album: 'goldberg', title: '변주 2', commons: 'Kimiko_Ishizaka_-_03_-_Variatio_2_a_1_Clav.ogg', dir: '9/9e', seconds: 0 },
  { id: 'goldberg-v3', album: 'goldberg', title: '변주 3 · 카논', commons: 'Kimiko_Ishizaka_-_04_-_Variatio_3_a_1_Clav_Canone_allUnisuono.ogg', dir: '2/21', seconds: 0 },
  { id: 'goldberg-v4', album: 'goldberg', title: '변주 4', commons: 'Kimiko_Ishizaka_-_05_-_Variatio_4_a_1_Clav.ogg', dir: 'f/f0', seconds: 0 },
  { id: 'goldberg-v5', album: 'goldberg', title: '변주 5', commons: 'Kimiko_Ishizaka_-_06_-_Variatio_5_a_1_ovvero_2_Clav.ogg', dir: '9/9d', seconds: 0 },
  { id: 'goldberg-v6', album: 'goldberg', title: '변주 6 · 카논', commons: 'Kimiko_Ishizaka_-_07_-_Variatio_6_a_1_Clav_Canone_alla_Seconda.ogg', dir: 'f/f9', seconds: 0 },
  { id: 'goldberg-v7', album: 'goldberg', title: '변주 7', commons: 'Kimiko_Ishizaka_-_08_-_Variatio_7_a_1_ovvero_2_Clav.ogg', dir: '1/1b', seconds: 0 },
  { id: 'goldberg-v8', album: 'goldberg', title: '변주 8', commons: 'Kimiko_Ishizaka_-_09_-_Variatio_8_a_2_Clav.ogg', dir: 'b/bc', seconds: 0 },
  { id: 'goldberg-v9', album: 'goldberg', title: '변주 9 · 카논', commons: 'Kimiko_Ishizaka_-_10_-_Variatio_9_a_1_Clav_Canone_alla_Terza.ogg', dir: '2/21', seconds: 0 },
  { id: 'goldberg-v10', album: 'goldberg', title: '변주 10 · 푸게타', commons: 'Kimiko_Ishizaka_-_11_-_Variatio_10_a_1_Clav_Fughetta.ogg', dir: 'f/f6', seconds: 0 },
  { id: 'goldberg-v11', album: 'goldberg', title: '변주 11', commons: 'Kimiko_Ishizaka_-_12_-_Variatio_11_a_2_Clav.ogg', dir: '2/2f', seconds: 0 },
  { id: 'goldberg-v12', album: 'goldberg', title: '변주 12 · 카논', commons: 'Kimiko_Ishizaka_-_13_-_Variatio_12_Canone_alla_Quarta.ogg', dir: 'e/e2', seconds: 0 },
  { id: 'goldberg-v13', album: 'goldberg', title: '변주 13', commons: 'Kimiko_Ishizaka_-_14_-_Variatio_13_a_2_Clav.ogg', dir: '4/49', seconds: 0 },
  { id: 'goldberg-v14', album: 'goldberg', title: '변주 14', commons: 'Kimiko_Ishizaka_-_15_-_Variatio_14_a_2_Clav.ogg', dir: 'd/d9', seconds: 0 },
  { id: 'goldberg-v15', album: 'goldberg', title: '변주 15 · 카논', commons: 'Kimiko_Ishizaka_-_16_-_Variatio_15_a_1_Clav_Canone_alla_Quinta.ogg', dir: '2/2e', seconds: 0 },
  { id: 'goldberg-v16', album: 'goldberg', title: '변주 16 · 서곡', commons: 'Kimiko_Ishizaka_-_17_-_Variatio_16_a_1_Clav_Ouverture.ogg', dir: 'a/af', seconds: 0 },
  { id: 'goldberg-v17', album: 'goldberg', title: '변주 17', commons: 'Kimiko_Ishizaka_-_18_-_Variatio_17_a_2_Clav.ogg', dir: '4/4b', seconds: 0 },
  { id: 'goldberg-v18', album: 'goldberg', title: '변주 18 · 카논', commons: 'Kimiko_Ishizaka_-_19_-_Variatio_18_a_1_Clav_Canone_alla_Sexta.ogg', dir: '7/75', seconds: 0 },
  { id: 'goldberg-v19', album: 'goldberg', title: '변주 19', commons: 'Kimiko_Ishizaka_-_20_-_Variatio_19_a_1_Clav.ogg', dir: '1/1e', seconds: 0 },
  { id: 'goldberg-v20', album: 'goldberg', title: '변주 20', commons: 'Kimiko_Ishizaka_-_21_-_Variatio_20_a_2_Clav.ogg', dir: 'f/f9', seconds: 0 },
  { id: 'goldberg-v21', album: 'goldberg', title: '변주 21 · 카논', commons: 'Kimiko_Ishizaka_-_22_-_Variatio_21_Canone_alla_Settima.ogg', dir: '0/02', seconds: 0 },
  { id: 'goldberg-v22', album: 'goldberg', title: '변주 22', commons: 'Kimiko_Ishizaka_-_23_-_Variatio_22_a_1_Clav.ogg', dir: 'e/e8', seconds: 0 },
  { id: 'goldberg-v23', album: 'goldberg', title: '변주 23', commons: 'Kimiko_Ishizaka_-_24_-_Variatio_23_a_2_Clav.ogg', dir: 'e/ec', seconds: 0 },
  { id: 'goldberg-v24', album: 'goldberg', title: '변주 24 · 카논', commons: 'Kimiko_Ishizaka_-_25_-_Variatio_24_a_1_Clav_Canone_allOttava.ogg', dir: '9/9f', seconds: 0 },
  { id: 'goldberg-v25', album: 'goldberg', title: '변주 25', commons: 'Kimiko_Ishizaka_-_26_-_Variatio_25_a_2_Clav.ogg', dir: '5/5f', seconds: 0 },
  { id: 'goldberg-v26', album: 'goldberg', title: '변주 26', commons: 'Kimiko_Ishizaka_-_27_-_Variatio_26_a_2_Clav.ogg', dir: 'e/e4', seconds: 0 },
  { id: 'goldberg-v27', album: 'goldberg', title: '변주 27 · 카논', commons: 'Kimiko_Ishizaka_-_28_-_Variatio_27_a_2_Clav_Canone_alla_Nona.ogg', dir: '8/8f', seconds: 0 },
  { id: 'goldberg-v28', album: 'goldberg', title: '변주 28', commons: 'Kimiko_Ishizaka_-_29_-_Variatio_28_a_2_Clav.ogg', dir: 'a/a5', seconds: 0 },
  { id: 'goldberg-v29', album: 'goldberg', title: '변주 29', commons: 'Kimiko_Ishizaka_-_30_-_Variatio_29_a_1_ovvero_2_Clav.ogg', dir: '0/0d', seconds: 0 },
  { id: 'goldberg-v30', album: 'goldberg', title: '변주 30 · 쿼들리벳', commons: 'Kimiko_Ishizaka_-_31_-_Variatio_30_a_1_Clav_Quodlibet.ogg', dir: 'c/c3', seconds: 0 },
  { id: 'goldberg-aria-da-capo', album: 'goldberg', title: '아리아 다 카포', commons: 'Kimiko_Ishizaka_-_32_-_Aria_da_Capo_Fine.ogg', dir: 'e/ee', seconds: 170 },
  { id: 'wtc1-p1', album: 'wtc', title: '전주곡 1번 C장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_01_Prelude_No._1_in_C_major,_BWV_846.ogg', dir: 'b/b6', seconds: 163, file: 'music/bach-wtc1-prelude1.m4a' },
  { id: 'wtc1-f1', album: 'wtc', title: '푸가 1번 C장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_02_Fugue_No._1_in_C_major,_BWV_846.ogg', dir: 'e/e1', seconds: 0 },
  { id: 'wtc1-p2', album: 'wtc', title: '전주곡 2번 c단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_03_Prelude_No._2_in_C_minor,_BWV_847.ogg', dir: '4/4d', seconds: 107 },
  { id: 'wtc1-f2', album: 'wtc', title: '푸가 2번 c단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_04_Fugue_No._2_in_C_minor,_BWV_847.ogg', dir: 'b/b0', seconds: 0 },
  { id: 'wtc1-p3', album: 'wtc', title: '전주곡 3번 C#장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_05_Prelude_No._3_in_C-sharp_major,_BWV_848.ogg', dir: '5/59', seconds: 0 },
  { id: 'wtc1-f3', album: 'wtc', title: '푸가 3번 C#장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_06_Fugue_No._3_in_C-sharp_major,_BWV_848.ogg', dir: 'b/b7', seconds: 0 },
  { id: 'wtc1-p4', album: 'wtc', title: '전주곡 4번 c#단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_07_Prelude_No._4_in_C-sharp_minor,_BWV_849.ogg', dir: 'f/f9', seconds: 178 },
  { id: 'wtc1-f4', album: 'wtc', title: '푸가 4번 c#단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_08_Fugue_No._4_in_C-sharp_minor,_BWV_849.ogg', dir: '2/21', seconds: 0 },
  { id: 'wtc1-p5', album: 'wtc', title: '전주곡 5번 D장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_09_Prelude_No._5_in_D_major,_BWV_850.ogg', dir: 'a/a0', seconds: 93 },
  { id: 'wtc1-p10', album: 'wtc', title: '전주곡 10번 e단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_19_Prelude_No._10_in_E_minor,_BWV_855.ogg', dir: 'c/cb', seconds: 121 },
  { id: 'wtc1-p12', album: 'wtc', title: '전주곡 12번 f단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_23_Prelude_No._12_in_F_minor,_BWV_857.ogg', dir: 'f/f3', seconds: 173 },
  { id: 'wtc1-p15', album: 'wtc', title: '전주곡 15번 G장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_29_Prelude_No._15_in_G_major,_BWV_860.ogg', dir: '8/81', seconds: 55 },
  { id: 'wtc1-p16', album: 'wtc', title: '전주곡 16번 g단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_31_Prelude_No._16_in_G_minor,_BWV_861.ogg', dir: '1/19', seconds: 134 },
  { id: 'wtc1-p17', album: 'wtc', title: '전주곡 17번 A♭장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_33_Prelude_No._17_in_A-flat_major,_BWV_862.ogg', dir: '8/86', seconds: 93 },
  { id: 'wtc1-p18', album: 'wtc', title: '전주곡 18번 g#단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_35_Prelude_No._18_in_G-sharp_minor,_BWV_863.ogg', dir: '5/5c', seconds: 122 },
  { id: 'wtc1-p19', album: 'wtc', title: '전주곡 19번 A장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_37_Prelude_No._19_in_A_major,_BWV_864.ogg', dir: 'b/be', seconds: 91 },
  { id: 'wtc1-p20', album: 'wtc', title: '전주곡 20번 a단조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_39_Prelude_No._20_in_A_minor,_BWV_865.ogg', dir: '9/9f', seconds: 85 },
  { id: 'wtc1-p23', album: 'wtc', title: '전주곡 23번 B장조', commons: 'Kimiko_Ishizaka_-_Bach_-_Well-Tempered_Clavier,_Book_1_-_45_Prelude_No._23_in_B_major,_BWV_868.ogg', dir: '6/63', seconds: 60 },
];

export const performerOf = (t: Track) => t.performer || ALBUMS[t.album].performer || '연주자 미상';
export const trackTitle = (t: Track) => `${ALBUMS[t.album].title.split(' ')[0]} · ${t.title}`;
export const commonsPage = (t: Track) => `https://commons.wikimedia.org/wiki/File:${t.commons}`;

/** 재생 주소: 앱 안 파일 → 원본 ogg → (ogg를 못 트는 사파리 등) Commons의 mp3 변환본 */
export function trackUrl(t: Track, base: string, canOgg: boolean): string {
  if (t.file) return new URL(t.file, base).href;
  if (t.url) {
    const isOgg = /\.(ogg|oga)$/i.test(t.url);
    if (!isOgg || canOgg) return t.url;
    const file = t.url.split('/').pop()!;
    return t.url.replace('/wikipedia/commons/', '/wikipedia/commons/transcoded/') + `/${file}.mp3`;
  }
  const name = encodeURIComponent(t.commons);
  return canOgg
    ? `https://upload.wikimedia.org/wikipedia/commons/${t.dir}/${name}`
    : `https://upload.wikimedia.org/wikipedia/commons/transcoded/${t.dir}/${name}/${name}.mp3`;
}
