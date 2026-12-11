import surveyed from "@/data/programs.json";
import gov24 from "@/data/programs-gov24.json";
import type { Interest, Program } from "@/types/program";
import { interestsOf, NEED_BY_ID } from "./interests";

type Raw = Omit<Program, "interests"> & { interests?: Interest[] };

/**
 * 자치구는 강남구, 서초구, 송파구, 마포구만 다룬다(2026-12-10 결정).
 * 조사표에 남아 있는 다른 구의 제도는 화면에서 뺀다.
 */
export const DISTRICTS = ["강남구", "서초구", "송파구", "마포구"];

const inScope = (p: Raw) => !p.rule.district || DISTRICTS.includes(p.rule.district);

/**
 * programs.json: 2026-12-10에 공식 누리집을 직접 읽어 정리한 제도.
 * programs-gov24.json: 정부24 공공서비스(혜택) 정보 API에서 가져온 제도(scripts/build-gov24.py).
 */
export const PROGRAMS: Program[] = [...(surveyed as Raw[]), ...(gov24 as Raw[])]
  .filter(inScope)
  .map((p) => ({ ...p, interests: p.interests ?? interestsOf(p), need: NEED_BY_ID[p.id] ?? p.need }));

export const PROGRAMS_CHECKED_AT = "2026-12-10";
export const GOV24_FETCHED_AT = (gov24 as Raw[])[0]?.checkedAt ?? "";
