import raw from "@/data/stories.json";
import type { Program, Track } from "@/types/program";
import { PROGRAMS } from "./programs";

/**
 * 첫 화면의 사례 카드. 실제 인물이 아니라 제도의 조건과 금액으로 만든 예시다.
 * who는 예시 인물, detail은 조건, gets는 받는 것이다.
 * detail과 gets의 숫자는 scripts/check-stories.py가 제도 데이터와 대조한다.
 */
export interface Story {
  program: Program;
  track: Track;
  who: string;
  detail: string;
  gets: string;
}

export const STORIES: Story[] = (raw as { program: string; track: Track; who: string; detail: string; gets: string }[])
  .map((s) => ({ ...s, program: PROGRAMS.find((p) => p.id === s.program) }))
  // 제도가 없어졌거나 그 갈래에서 빠진 사례는 보여 주지 않는다.
  .filter((s): s is Story => !!s.program && s.program.tracks.includes(s.track));
