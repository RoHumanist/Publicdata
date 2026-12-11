import type { QuestionId, UserProfile } from "@/types/subscription";
import type { ProgramMatch } from "./match-programs";

export const QUESTIONS: Record<QuestionId, { title: string; short: string }> = {
  age: { title: "몇 살이에요?", short: "나이" },
  where: { title: "어디에 살아요?", short: "사는 곳" },
  work: { title: "지금 무슨 일을 하고 있어요?", short: "하는 일" },
  home: { title: "어떻게 살고 있어요?", short: "사는 형태" },
  income: { title: "소득과 자산은 어느 정도예요?", short: "소득과 자산" },
  own: { title: "집과 결혼 여부를 알려 주세요", short: "주택 소유와 혼인" },
  account: { title: "청약통장이 있어요?", short: "청약통장" },
};

/** 같은 수의 제도가 걸려 있을 때 먼저 묻는 순서 (답하기 쉬운 것부터) */
const ORDER: QuestionId[] = ["age", "where", "work", "home", "income", "own", "account"];

/**
 * 다음에 물을 질문. 아직 탈락하지 않은 제도 가운데 가장 많은 제도의 판정이 걸려 있는 질문을 고른다.
 * count는 그 질문에 답하면 판정이 나아가는 제도 수다.
 */
export function nextQuestion(
  matches: ProgramMatch[],
  skipped: QuestionId[]
): { id: QuestionId; count: number } | null {
  const count = new Map<QuestionId, number>();
  for (const m of matches) {
    if (m.verdict === "불가") continue;
    for (const q of m.asks) count.set(q, (count.get(q) ?? 0) + 1);
  }
  let best: { id: QuestionId; count: number } | null = null;
  for (const id of ORDER) {
    const n = count.get(id) ?? 0;
    if (n === 0 || skipped.includes(id)) continue;
    if (!best || n > best.count) best = { id, count: n };
  }
  return best;
}

const WORK_LABEL = { 근로: "일하는 중", 미취업: "구직 중", 학생: "학생" } as const;

/** 답한 조건을 한 줄로 보여 주는 낱말들 */
export function answerSummary(p: UserProfile): string[] {
  const out: string[] = [];
  const has = (q: QuestionId) => p.answered.includes(q);
  if (has("age")) out.push(`만 ${p.age}세`);
  if (has("where")) out.push(p.livesInSeoul ? (p.district ? `서울 ${p.district}` : "서울") : "서울 밖");
  if (has("work")) out.push(WORK_LABEL[p.work]);
  if (has("home")) out.push(`${p.isSolo ? "혼자" : "함께"} · ${p.housing}`);
  if (has("income")) out.push(`월 ${p.monthlyIncome.toLocaleString("ko-KR")}만원`);
  if (has("own")) out.push(p.isHomeless ? "무주택" : "주택 보유");
  if (has("account")) out.push(p.hasAccount ? "청약통장 있음" : "청약통장 없음");
  return out;
}
