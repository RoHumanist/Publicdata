import surveyed from "@/data/programs.json";
import gov24 from "@/data/programs-gov24.json";
import districts from "@/data/programs-districts.json";
import type { Program } from "@/types/program";
import { tracksOf, NEED_BY_ID } from "./tracks";

type Raw = Omit<Program, "tracks">;

/**
 * 자치구는 강남구, 서초구, 송파구, 마포구만 다룬다(2026-12-10 결정).
 * 조사표에 남아 있는 다른 구의 제도는 화면에서 뺀다.
 */
export const DISTRICTS = ["강남구", "서초구", "송파구", "마포구"];

const inScope = (p: Raw) => !p.rule.district || DISTRICTS.includes(p.rule.district);

const ALL = [...(surveyed as Raw[]), ...(gov24 as Raw[]), ...(districts as Raw[])];
/** 구청 누리집에서 다시 확인한 제도가 대신하는 옛 제도. 같은 제도가 두 번 보이지 않게 뺀다. */
const REPLACED = new Set(ALL.map((p) => p.replaces).filter(Boolean));

/**
 * programs.json: 2026-12-10에 공식 누리집을 직접 읽어 정리한 제도.
 * programs-gov24.json: 정부24 공공서비스(혜택) 정보 API에서 가져온 제도(scripts/build-gov24.py).
 * programs-districts.json: 2026-12-14에 강남구, 서초구, 송파구 구청 누리집에서 조사한 제도와
 *   2026-12-15에 조사한 서울시·네 자치구의 청년 창업 제도(scripts/build-districts.py).
 */
export const PROGRAMS: Program[] = ALL
  .filter(inScope)
  .filter((p) => !REPLACED.has(p.id))
  // 갈래는 조사표의 분류(need)로 정하고, 카드에는 고친 분류를 보여 준다.
  .map((p) => ({ ...p, tracks: tracksOf(p), need: NEED_BY_ID[p.id] ?? p.need }));

export const PROGRAMS_CHECKED_AT = "2026-12-10";
export const GOV24_FETCHED_AT = (gov24 as Raw[])[0]?.checkedAt ?? "";
/** 정부24에서 가져온 제도를 공식 누리집과 대조한 날(가장 최근)과, 대조하지 못한 제도 수 */
export const GOV24_OFFICIAL_AT = (gov24 as Raw[]).reduce((a, p) => (p.officialAt && p.officialAt > a ? p.officialAt : a), "");
export const GOV24_UNVERIFIED = (gov24 as Raw[]).filter((p) => !p.officialAt).length;

export const DISTRICTS_CHECKED_AT = (districts as Raw[]).reduce((a, p) => (p.checkedAt > a ? p.checkedAt : a), "");
/** 공식 누리집을 확인한 날(겹치는 날은 한 번만) */
const CHECKED_DATES = [...new Set([
  PROGRAMS_CHECKED_AT,
  ...(gov24 as Raw[]).map((p) => p.officialAt ?? ""),
  ...(districts as Raw[]).map((p) => p.checkedAt),
].filter(Boolean))].sort();

/** 화면 아래에 붙이는 출처 문장 */
export const SOURCE_NOTE =
  `제도 내용은 ${CHECKED_DATES.join(", ")}에 공식 누리집에서 확인한 것이에요.` +
  (GOV24_UNVERIFIED > 0
    ? ` 공식 누리집과 아직 대조하지 못한 ${GOV24_UNVERIFIED}건은 ${GOV24_FETCHED_AT}에 정부24에서 가져온 내용이라 "확인 필요"로 보여요.`
    : "");
