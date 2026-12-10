import raw from "@/data/programs.json";
import type { Program } from "@/types/program";

/** 2026-12-10에 공식 누리집에서 확인해 정리한 지원 제도 목록 */
export const PROGRAMS = raw as Program[];

export const PROGRAMS_CHECKED_AT = "2026-12-10";
