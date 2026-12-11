import raw from "@/data/stories.json";
import type { Interest, Program } from "@/types/program";
import { PROGRAMS } from "./programs";

/**
 * 첫 화면의 사례 카드. 실제 인물이 아니라 제도의 조건과 금액으로 만든 예시다.
 * who는 예시 인물, detail은 조건, gets는 받는 것이다.
 * detail과 gets의 숫자는 scripts/check-stories.py가 제도 데이터와 대조한다.
 */
export interface Story {
  program: Program;
  interest: Interest;
  who: string;
  detail: string;
  gets: string;
}

export const STORIES: Story[] = (raw as { program: string; interest: Interest; who: string; detail: string; gets: string }[])
  .map((s) => ({ ...s, program: PROGRAMS.find((p) => p.id === s.program) }))
  .filter((s): s is Story => !!s.program);
