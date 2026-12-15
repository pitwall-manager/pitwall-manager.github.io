import { useLiveQuery } from 'dexie-react-hooks';
import { useEffect, useState } from 'react';
import { HAND_FONTS, HIGHLIGHTERS, HIGHLIGHTER_ORDER, PAPERS, nextFreeColor, type HandFont, type PaperTheme } from '../assets/registry';
import { db } from '../data/db';
import { addSubject, updateSubject } from '../data/repo';
import { setPrefs, usePrefs } from '../data/prefs';
import { HandInput } from './HandInput';
import { HighlightSwatch } from './Highlight';
import { Sheet } from './Sheet';
import { downloadBackup, parseBackup, restoreBackup } from '../data/backup';
import { isIOS, isStandalone, useInstallPrompt } from './install';

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const prefs = usePrefs();
  const subjects = useLiveQuery(() => db.subjects.orderBy('order').filter((s) => !s.archived).toArray(), []) ?? [];
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const install = useInstallPrompt();
  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      const data = parseBackup(await file.text());
      const when = new Date(data.exportedAt).toLocaleString('ko-KR');
      if (!confirm(`${when}에 만든 백업으로 바꿀까요?\n지금 플래너의 기록은 백업 내용으로 덮어써져요.`)) return;
      const { rows } = await restoreBackup(data);
      setMsg(`불러왔어요 (${rows}개 기록). 잠시 후 새로 고칠게요.`);
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      setMsg(e instanceof Error && !(e instanceof SyntaxError) ? e.message : '파일을 읽지 못했어요');
    }
  };
  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted);
  }, []);

  return (
    <Sheet title="설정" onClose={onClose}>
      <h3 className="sheet-h3">종이</h3>
      <div className="paper-chips">
        {(Object.keys(PAPERS) as PaperTheme[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`paper-chip ${prefs.paper === k ? 'is-on' : ''}`}
            style={{ backgroundImage: `url(${PAPERS[k].texture})` }}
            onClick={() => setPrefs({ paper: k })}
          >
            {PAPERS[k].label}
          </button>
        ))}
      </div>

      <h3 className="sheet-h3">손글씨</h3>
      <div className="font-opts">
        {(Object.keys(HAND_FONTS) as HandFont[]).map((k) => (
          <button
            key={k}
            type="button"
            className={`font-opt ${prefs.font === k ? 'is-on' : ''}`}
            onClick={() => setPrefs({ font: k })}
          >
            <span className="font-sample" style={{ fontFamily: HAND_FONTS[k].family, fontSize: HAND_FONTS[k].size + 3 }}>
              오늘도 한 줄씩, 수학 2단원
            </span>
            <span className="print print-tiny">{HAND_FONTS[k].label}</span>
          </button>
        ))}
      </div>

      <h3 className="sheet-h3">필기와 넘김</h3>
      <div className="font-opts">
        <button type="button" className={`font-opt ${prefs.fingerInk ? 'is-on' : ''}`} onClick={() => setPrefs({ fingerInk: !prefs.fingerInk })}>
          <span>손가락·마우스로도 필기</span>
          <span className="print print-tiny">{prefs.fingerInk ? '켬' : '끔 · 펜슬/S펜만 필기'}</span>
        </button>
        <button type="button" className="font-opt" onClick={() => setPrefs({ flip: prefs.flip === 'auto' ? 'simple' : 'auto' })}>
          <span>페이지 넘김</span>
          <span className="print print-tiny">{prefs.flip === 'auto' ? '종이처럼 휘어지게' : '간단하게 (저사양)'}</span>
        </button>
      </div>

      <h3 className="sheet-h3">속지 · 손맛</h3>
      <div className="paper-chips">
        {([['plain', '무지'], ['lines', '줄'], ['grid', '모눈']] as const).map(([k, label]) => (
          <button key={k} type="button" className={`paper-chip inner-chip inner-chip--${k} ${prefs.inner === k ? 'is-on' : ''}`}
            style={{ backgroundImage: `url(${PAPERS[prefs.paper].texture})` }} onClick={() => setPrefs({ inner: k })}>{label}</button>
        ))}
      </div>
      <div className="font-opts" style={{ marginTop: 8 }}>
        <button type="button" className={`font-opt ${prefs.sound ? 'is-on' : ''}`} onClick={() => setPrefs({ sound: !prefs.sound })}>
          <span>넘김 · 펜 소리</span><span className="print print-tiny">{prefs.sound ? '켬' : '끔'}</span>
        </button>
        <button type="button" className={`font-opt ${prefs.haptics ? 'is-on' : ''}`} onClick={() => setPrefs({ haptics: !prefs.haptics })}>
          <span>진동</span><span className="print print-tiny">{prefs.haptics ? '켬 (지원 기기)' : '끔'}</span>
        </button>
      </div>

      <h3 className="sheet-h3">과목과 형광펜</h3>
      <ul className="subject-list">
        {subjects.map((s) => (
          <li key={s.id} className="subject-row">
            <HandInput className="hand subject-row-name" seedKey={`set-${s.id}`} value={s.name} maxLength={8}
              onSave={(v) => v.trim() && updateSubject(s.id, { name: v.trim() })} ariaLabel="과목 이름" />
            <div className="color-opts">
              {HIGHLIGHTER_ORDER.map((c) => (
                <button key={c} type="button"
                  className={`color-opt ${s.color === c ? 'is-on' : ''} ${s.color !== c && subjects.some((o) => o.color === c) ? 'is-used' : ''}`}
                  aria-label={HIGHLIGHTERS[c].label} onClick={() => updateSubject(s.id, { color: c })}>
                  <HighlightSwatch color={c} width={22} height={11} seedKey={`c-${s.id}-${c}`} />
                </button>
              ))}
            </div>
            <button type="button" className="link-btn" onClick={() => updateSubject(s.id, { archived: true })}>빼기</button>
          </li>
        ))}
      </ul>
      <button type="button" className="link-btn" onClick={() => addSubject('새 과목', nextFreeColor(subjects.map((x) => x.color)))}>
        + 과목 추가
      </button>

      <h3 className="sheet-h3">백업</h3>
      <div className="backup-row">
        <button type="button" className="font-opt is-on" onClick={() => downloadBackup().then(() => setMsg('백업 파일을 저장했어요'))}>
          <span>백업 파일 저장</span><span className="print print-tiny">JSON · 모든 기록과 설정</span>
        </button>
        <label className="font-opt">
          <span>백업 불러오기</span><span className="print print-tiny">지금 기록을 덮어써요</span>
          <input type="file" accept="application/json,.json" hidden onChange={(e) => { onImport(e.target.files?.[0]); e.target.value = ''; }} />
        </label>
      </div>
      <p className="sheet-note">
        마지막 백업: {prefs.lastBackupAt ? new Date(prefs.lastBackupAt).toLocaleDateString('ko-KR') : '아직 없음'} · 일주일마다 알려 드려요.
        {msg && <><br /><b>{msg}</b></>}
      </p>

      <h3 className="sheet-h3">앱으로 설치</h3>
      {isStandalone() ? (
        <p className="sheet-note">홈 화면 앱으로 쓰고 있어요 ✓ 인터넷이 없어도 열려요.</p>
      ) : install ? (
        <button type="button" className="font-opt is-on" onClick={install}><span>홈 화면에 설치</span><span className="print print-tiny">오프라인에서도 열려요</span></button>
      ) : isIOS() ? (
        <p className="sheet-note">Safari 아래쪽 <b>공유 버튼(□↑)</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요. 아이폰은 홈 화면에 추가해야 기록이 오래 안전하게 남아요.</p>
      ) : (
        <p className="sheet-note">브라우저 메뉴의 <b>앱 설치</b> 또는 <b>홈 화면에 추가</b>로 설치할 수 있어요. 한 번 열면 오프라인에서도 동작해요.</p>
      )}

      <p className="sheet-note">
        저장 공간: {persisted === null ? '확인 중' : persisted ? '영구 저장 허용됨 ✓' : '브라우저가 정리할 수 있음 (홈 화면 설치 시 안전)'}
      </p>
    </Sheet>
  );
}
