import type { ProgramMatch } from "./match-programs";

/**
 * 챙길 일. 사용자가 찾아보지 않아도 앱이 먼저 "지금 이것을 할 수 있다"고 말하기 위한 목록이다.
 *
 * - now: 지금 접수 중이고 마감일이 있는 제도.
 * - soon: 접수 시작일이 공고된 제도.
 * - announced: 운영 기관이 다음 일정의 달을 공지한 제도(nextFrom).
 * - cycle: 올해 모집은 끝났고, 지난 모집 날짜로 다음 시기를 가늠한 제도(pastPeriods).
 *   공고가 아니라 지난해 날짜에서 나온 것이라 화면에 "지난해 기준"이라고 밝힌다.
 *
 * 지금은 화면과 캘린더 파일이 이 목록을 쓴다. 서버 알림을 붙일 때도 같은 목록에서 보낼 말을 만든다.
 */
export type AgendaKind = "now" | "soon" | "announced" | "cycle";

export interface AgendaItem {
  match: ProgramMatch;
  kind: AgendaKind;
  /** 정렬과 캘린더에 쓰는 날짜(YYYY-MM-DD). now는 마감일, soon은 시작일, announced는 그 달 1일, cycle은 가늠한 시작일. */
  date: string;
  /** 오늘부터 date까지 남은 날 */
  days: number;
  /** 시기를 한마디로: "11일 남음", "1월 예정", "1월 말쯤" */
  when: string;
  /** 근거를 담은 한 줄 */
  line: string;
  /** 신청 전에 미리 갖춰야 하는 것 */
  prepare: string[];
}

/** 이 날 수 안에 오는 일만 "챙길 일"로 본다 */
export const AGENDA_HORIZON_DAYS = 120;

const DAY = 24 * 60 * 60 * 1000;
const time = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
export const diffDays = (to: string, from: string) => Math.round((time(to) - time(from)) / DAY);
const month = (d: string) => Number(d.slice(5, 7));
const md = (d: string) => `${month(d)}월 ${Number(d.slice(8, 10))}일`;
/** 날짜를 초, 중순, 말로 뭉뚱그린다. 지난해 날짜로 가늠한 시기를 날짜까지 적으면 확정된 일정처럼 보이기 때문이다. */
const around = (d: string) => {
  const day = Number(d.slice(8, 10));
  return `${month(d)}월 ${day <= 10 ? "초" : day <= 20 ? "중순" : "말"}쯤`;
};

/** 지난 날짜를 해만 바꿔 오늘 이후의 가장 가까운 날로 옮긴다 (2월 29일은 28일로) */
function nextOccurrence(past: string, today: string): string {
  let year = Number(past.slice(0, 4));
  let moved = past;
  while (moved < today) {
    year += 1;
    const tail = past.slice(4) === "-02-29" && new Date(Date.UTC(year, 1, 29)).getUTCMonth() !== 1 ? "-02-28" : past.slice(4);
    moved = `${year}${tail}`;
  }
  return moved;
}

function itemFor(match: ProgramMatch, today: string): AgendaItem | null {
  const p = match.program;
  const prepare = p.prepare ?? [];
  const make = (kind: AgendaKind, date: string, when: string, line: string): AgendaItem => ({
    match, kind, date, days: diffDays(date, today), when, line: /[.!?]$/.test(line) ? line : `${line}.`, prepare,
  });

  if (match.live === "접수 중" && p.deadline) {
    const days = diffDays(p.deadline, today);
    return make("now", p.deadline, days === 0 ? "오늘 마감" : `${days}일 남음`, `${md(p.deadline)}까지 신청을 받아요.`);
  }
  if (match.live === "접수 예정" && p.opens) {
    const days = diffDays(p.opens, today);
    return make("soon", p.opens, days === 1 ? "내일 시작" : `${days}일 뒤 시작`, `${md(p.opens)}부터 신청을 받아요.`);
  }
  // 지금 접수 중이거나 연중 받는 제도는 따로 챙길 날짜가 없다
  if (match.live === "접수 중" || match.live === "상시") return null;

  if (p.nextFrom) {
    const date = `${p.nextFrom}-01`;
    // 공지된 달이 이미 지났으면 그 공지는 낡은 것이라 쓰지 않는다
    if (date.slice(0, 7) >= today.slice(0, 7)) {
      return make("announced", date < today ? today : date, `${month(date)}월 예정`, p.nextNote ?? "다음 일정이 공지됐어요.");
    }
  }
  if (p.pastPeriods?.length) {
    const next = p.pastPeriods
      .map((period) => ({ period, date: nextOccurrence(period.opens ?? period.deadline, today) }))
      .sort((a, b) => a.date.localeCompare(b.date))[0];
    const was = next.period.opens
      ? `${md(next.period.opens)}부터 ${md(next.period.deadline)}까지`
      : `${md(next.period.deadline)}까지`;
    // 달이 적힌 공지는 그 달이 지나면 낡은 것이라 붙이지 않는다
    const fresh = p.nextNote && (!p.nextFrom || p.nextFrom >= today.slice(0, 7));
    const tail = fresh ? ` ${p.nextNote}` : " 다음 공고는 아직 올라오지 않았어요.";
    return make("cycle", next.date, around(next.date), `지난 모집은 ${was} 받았어요.${tail}`);
  }
  return null;
}

/**
 * 판정이 끝난 제도 목록에서 챙길 일을 가까운 순서로 뽑는다.
 * 조건에 맞지 않는 제도(불가)는 넣지 않는다.
 */
export function buildAgenda(matches: ProgramMatch[], today: string, horizon = AGENDA_HORIZON_DAYS): AgendaItem[] {
  return matches
    .filter((m) => m.verdict !== "불가")
    .map((m) => itemFor(m, today))
    .filter((x): x is AgendaItem => x !== null && x.days >= 0 && x.days <= horizon)
    .sort((a, b) => a.date.localeCompare(b.date) || a.match.program.name.localeCompare(b.match.program.name, "ko"));
}
