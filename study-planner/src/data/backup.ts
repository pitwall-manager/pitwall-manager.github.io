import { db } from './db';
import { getPrefs, setPrefs, type Prefs } from './prefs';

/**
 * JSON 백업: 모든 IndexedDB 표 + 화면 설정.
 * 가져오기는 '덮어쓰기' (현재 기록을 지우고 백업 내용으로 바꿈).
 */
const APP = 'study-planner';
const FORMAT = 1;
const WEEK = 7 * 86_400_000;

export interface BackupFile {
  app: typeof APP;
  format: number;
  exportedAt: string;
  prefs: Partial<Prefs>;
  tables: Record<string, unknown[]>;
}

export async function makeBackup(): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {};
  await db.transaction('r', db.tables, async () => {
    for (const t of db.tables) tables[t.name] = await t.toArray();
  });
  const { lastBackupAt: _a, backupSnoozedAt: _b, ...prefs } = getPrefs();
  return { app: APP, format: FORMAT, exportedAt: new Date().toISOString(), prefs, tables };
}

const fileName = () => {
  const d = new Date();
  return `planner-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
};

/** 안드로이드 앱(Capacitor) 안에서 실행 중인지 */
export const isNativeApp = () =>
  !!(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.();

export async function downloadBackup(): Promise<void> {
  const data = await makeBackup();
  const text = JSON.stringify(data);
  const name = fileName();
  if (isNativeApp()) {
    // 앱 안에서는 브라우저 다운로드가 안 되므로 파일을 만든 뒤 공유 창 (드라이브·카톡·파일에 저장)
    const [{ Filesystem, Directory, Encoding }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
    const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: '플래너 백업', files: [uri], dialogTitle: '백업 파일 저장할 곳' });
  } else {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  setPrefs({ lastBackupAt: Date.now() });
}

export function parseBackup(text: string): BackupFile {
  const data = JSON.parse(text) as BackupFile;
  if (!data || data.app !== APP || typeof data.tables !== 'object') throw new Error('플래너 백업 파일이 아니에요');
  if (data.format > FORMAT) throw new Error('더 새 버전 앱에서 만든 백업이에요. 앱을 새로고침해 주세요');
  return data;
}

/** 백업으로 덮어쓰기. 알 수 없는 표는 무시 */
export async function restoreBackup(data: BackupFile): Promise<{ rows: number }> {
  let rows = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear();
      const list = data.tables[t.name];
      if (Array.isArray(list) && list.length) {
        await t.bulkPut(list);
        rows += list.length;
      }
    }
  });
  if (data.prefs) setPrefs({ ...data.prefs, lastBackupAt: Date.now() });
  return { rows };
}

/** 주 1회 백업 알림이 필요한가 (기록이 있고, 7일 넘게 백업 안 했고, 하루 안에 '나중에' 안 눌렀을 때) */
export async function backupDue(now = Date.now()): Promise<number | null> {
  const p = getPrefs();
  if (!p.firstUseAt) {
    setPrefs({ firstUseAt: now });
    return null;
  }
  const since = p.lastBackupAt ?? p.firstUseAt;
  if (now - since < WEEK) return null;
  if (p.backupSnoozedAt && now - p.backupSnoozedAt < 86_400_000) return null;
  if ((await db.sessions.count()) + (await db.tasks.count()) === 0) return null;
  return Math.floor((now - since) / 86_400_000);
}
