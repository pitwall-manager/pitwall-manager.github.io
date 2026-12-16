import Dexie, { type EntityTable } from 'dexie';
import type { HighlighterColor } from '../assets/registry';
import type { DateKey } from '../core/day';

export interface Subject {
  id: string;
  name: string;
  color: HighlighterColor;
  order: number;
  archived?: boolean;
}

/** 필기 획 한 개 — perfect-freehand 입력 점 [x, y, pressure] */
export interface InkStroke {
  points: [number, number, number][];
  color: string;
  size: number;
  pen?: boolean; // 실제 필압이 있는 펜으로 쓴 획
}

export interface Task {
  id: string; // `${date}#${slot}`
  date: DateKey;
  slot: number; // 0~14 (일간 페이지 줄 번호)
  subjectId: string | null;
  text: string;
  ink?: InkStroke[]; // 필기로 쓴 할 일 (3단계)
  done: boolean;
  movedTo?: DateKey; // 다음 날로 옮겨쓴 할 일
  updatedAt: number;
}

export interface Session {
  id: string;
  subjectId: string;
  start: number;
  end: number | null;
  pauses: { start: number; end: number | null }[];
}

export interface Stroke {
  id: string;
  page: string; // 예: 'day:2026-12-15'
  stroke: InkStroke;
  createdAt: number;
}

export interface Goal {
  id: string;
  period: 'week' | 'month' | 'year';
  start: DateKey;
  text: string;
  subjectTargets: Record<string, number>; // subjectId → 목표 분
  todos?: WeekTodo[]; // 주간 할 일 (요일 칸으로 내려보낼 수 있음)
}

export interface WeekTodo {
  id: string;
  text: string;
  subjectId: string | null;
  done: boolean;
  sentTo?: DateKey;
}

export interface PlanEvent {
  id: string;
  date: DateKey;
  kind: 'exam' | 'assessment' | 'schedule';
  title: string;
  dday?: boolean; // 일간 페이지 D-day 칸에 띄울지
}

export interface Review {
  id: string;
  period: 'week' | 'month' | 'year';
  start: DateKey;
  good: string;
  bad: string;
  next: string;
}

export interface Decoration {
  id: string;
  page: string;
  kind: 'sticker' | 'tape' | 'postit' | 'drawing' | 'photo' | 'text';
  x: number;
  y: number;
  rotation: number;
  scale: number;
  z: number;
  content: unknown;
}

/** 일간 페이지 메타: 오늘의 목표 / 메모 4줄 */
export interface DayPage {
  date: DateKey;
  goal: string;
  memo: string[];
  carry?: 'done' | 'dismissed'; // 옮겨쓰기 제안 처리 여부
}

export const db = new Dexie('study-planner') as Dexie & {
  subjects: EntityTable<Subject, 'id'>;
  tasks: EntityTable<Task, 'id'>;
  sessions: EntityTable<Session, 'id'>;
  strokes: EntityTable<Stroke, 'id'>;
  goals: EntityTable<Goal, 'id'>;
  events: EntityTable<PlanEvent, 'id'>;
  reviews: EntityTable<Review, 'id'>;
  decorations: EntityTable<Decoration, 'id'>;
  days: EntityTable<DayPage, 'date'>;
  assets: EntityTable<Asset, 'id'>;
};

db.version(1).stores({
  subjects: 'id, order',
  tasks: 'id, date, done',
  sessions: 'id, start, end, subjectId',
  strokes: 'id, page',
  goals: 'id, [period+start]',
  events: 'id, date',
  reviews: 'id, [period+start]',
  decorations: 'id, page',
  days: 'date',
});

// v2: 내 스티커(PNG) 보관함
db.version(2).stores({ assets: 'id, createdAt' });

export interface Asset { id: string; kind: 'sticker'; src: string; createdAt: number }

db.on('populate', (tx) => {
  const defaults: [string, HighlighterColor][] = [
    ['국어', 'yellow'],
    ['수학', 'green'],
    ['영어', 'pink'],
    ['과학', 'sky'],
    ['사회', 'orange'],
  ];
  tx.table('subjects').bulkAdd(
    defaults.map(([name, color], order) => ({ id: `s${order + 1}`, name, color, order })),
  );
});

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`);
