import { useLiveQuery } from 'dexie-react-hooks';
import { useRef, useState, useSyncExternalStore } from 'react';
import { POSTIT_COLORS, STICKERS, TAPES, type TapePattern } from '../assets/stickers';
import { db } from '../data/db';
import {
  addDeco, addMySticker, decoStore, decoUndoInfo, duplicateDeco, fileToDataUrl, removeDeco, reorderDeco,
  saveDeco, setDecoUi, undoDeco, useDecoUi,
} from '../data/deco';
import type { PhotoContent, PostitContent, TapeContent, TextContent } from './DecoLayer';

type Tab = 'sticker' | 'tape' | 'postit' | 'photo' | 'text';
const TABS: { id: Tab; label: string }[] = [
  { id: 'sticker', label: '스티커' },
  { id: 'tape', label: '테이프' },
  { id: 'postit', label: '포스트잇' },
  { id: 'photo', label: '사진' },
  { id: 'text', label: '글상자' },
];

const spot = () => ({ x: 240 + (Math.random() - 0.5) * 80, y: 300 + (Math.random() - 0.5) * 120, rotation: (Math.random() - 0.5) * 12, scale: 1 });

/** 꾸미기 모드에서 책상 위에 펼쳐지는 꾸미기 서랍 */
export function DecoDrawer({ fallbackPage }: { fallbackPage: string }) {
  const ui = useDecoUi();
  const page = ui.target ?? fallbackPage;
  const items = decoStore.use(page) ?? [];
  const sel = items.find((d) => d.id === ui.selected) ?? null;
  const [tab, setTab] = useState<Tab>('sticker');
  const mine = useLiveQuery(() => db.assets.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const undoSize = useSyncExternalStore(decoUndoInfo.subscribe, decoUndoInfo.size);
  const stickerFile = useRef<HTMLInputElement>(null);
  const photoFile = useRef<HTMLInputElement>(null);

  const add = (kind: Parameters<typeof addDeco>[0]['kind'], content: unknown) => addDeco({ page, kind, content, ...spot() });
  const patch = (c: object) => sel && saveDeco(sel, { ...sel, content: { ...(sel.content as object), ...c } });

  return (
    <div className="deco-drawer paper-card">
      <div className="deco-tabs">
        {TABS.map((t) => (
          <button key={t.id} type="button" className={`deco-tab ${tab === t.id ? 'is-on' : ''}`} onClick={() => { setTab(t.id); setDecoUi({ tool: 'select', selected: null }); }}>{t.label}</button>
        ))}
        <button type="button" className={`deco-tab ${ui.tool === 'draw' ? 'is-on' : ''}`} onClick={() => setDecoUi({ tool: ui.tool === 'draw' ? 'select' : 'draw', selected: null })}>그리기</button>
        <span className="deco-spacer" />
        <button type="button" className="desk-btn desk-btn--small" disabled={!undoSize} onClick={() => undoDeco()} aria-label="실행취소">↶</button>
        <button type="button" className="timer-btn timer-btn--start" onClick={() => setDecoUi({ on: false, selected: null, tool: 'select' })}>완료</button>
      </div>

      {sel ? (
        <div className="deco-row">
          <button type="button" className="deco-act" onClick={() => reorderDeco(sel, 1)}>앞으로</button>
          <button type="button" className="deco-act" onClick={() => reorderDeco(sel, -1)}>뒤로</button>
          <button type="button" className="deco-act" onClick={() => duplicateDeco(sel)}>복제</button>
          <button type="button" className="deco-act deco-act--del" onClick={() => removeDeco(sel)}>삭제</button>
          {sel.kind === 'tape' && (
            <>
              <button type="button" className="deco-act" onClick={() => patch({ length: Math.max(40, (sel.content as TapeContent).length - 30) })}>짧게</button>
              <button type="button" className="deco-act" onClick={() => patch({ length: Math.min(460, (sel.content as TapeContent).length + 30) })}>길게</button>
            </>
          )}
          {sel.kind === 'postit' && POSTIT_COLORS.map((c) => (
            <button key={c} type="button" className="deco-swatch" style={{ background: c }} onClick={() => patch({ color: c })} aria-label="포스트잇 색" />
          ))}
          {(sel.kind === 'postit' || sel.kind === 'text') && (
            <input className="deco-input" placeholder="메모 쓰기" defaultValue={(sel.content as PostitContent | TextContent).text} key={sel.id}
              onChange={(e) => patch({ text: e.target.value })} />
          )}
          {sel.kind === 'photo' && (
            <input className="deco-input" placeholder="사진 설명" defaultValue={(sel.content as PhotoContent).caption} key={sel.id}
              onChange={(e) => patch({ caption: e.target.value })} />
          )}
          <span className="print print-tiny deco-tip">끌어서 이동 · 두 손가락으로 돌리기/크기 · 마우스는 모서리 손잡이</span>
        </div>
      ) : ui.tool === 'draw' ? (
        <div className="deco-row"><span className="print print-tiny">페이지 위에 자유롭게 그려요. 그린 그림도 옮기고 돌릴 수 있어요. (펜 색은 펜 꽂이 색)</span></div>
      ) : (
        <div className="deco-row deco-palette">
          {tab === 'sticker' && (
            <>
              {Object.entries(STICKERS).map(([name, s]) => (
                <button key={name} type="button" className="deco-pick" onClick={() => add('sticker', { name })} title={s.label}>
                  <svg viewBox="0 0 100 100" width={38} height={38}>{s.svg}</svg>
                </button>
              ))}
              {mine.map((a) => (
                <button key={a.id} type="button" className="deco-pick" onClick={() => add('sticker', { src: a.src })}>
                  <img src={a.src} width={36} height={36} alt="" />
                </button>
              ))}
              <button type="button" className="deco-pick deco-pick--add" onClick={() => stickerFile.current?.click()}>+ PNG</button>
              <input ref={stickerFile} type="file" accept="image/png,image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) await addMySticker(f); e.target.value = ''; }} />
            </>
          )}
          {tab === 'tape' && (Object.keys(TAPES) as TapePattern[]).map((p) => (
            <button key={p} type="button" className="deco-pick deco-pick--tape" onClick={() => add('tape', { pattern: p, length: 150 } satisfies TapeContent)}>
              <span style={{ background: TAPES[p].css }} />
            </button>
          ))}
          {tab === 'postit' && POSTIT_COLORS.map((c) => (
            <button key={c} type="button" className="deco-pick" onClick={() => add('postit', { color: c, text: '' } satisfies PostitContent)}>
              <span className="deco-mini-postit" style={{ background: c }} />
            </button>
          ))}
          {tab === 'photo' && (
            <>
              <button type="button" className="deco-pick deco-pick--add" onClick={() => photoFile.current?.click()}>사진 고르기</button>
              <input ref={photoFile} type="file" accept="image/*" hidden onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) add('photo', { src: await fileToDataUrl(f, 700, 'image/jpeg'), caption: '' } satisfies PhotoContent);
                e.target.value = '';
              }} />
              <span className="print print-tiny">폴라로이드로 붙어요</span>
            </>
          )}
          {tab === 'text' && ['#24211f', '#27449a', '#b5322a'].map((c) => (
            <button key={c} type="button" className="deco-pick" onClick={() => add('text', { text: '', color: c } satisfies TextContent)}>
              <span className="hand" style={{ color: c, fontSize: 18 }}>가</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
