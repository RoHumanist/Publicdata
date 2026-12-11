"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/lib/filter-context";
import { GOV24_FETCHED_AT, PROGRAMS, PROGRAMS_CHECKED_AT } from "@/lib/programs";
import { LIVE_ORDER, matchPrograms } from "@/lib/match-programs";
import { INTERESTS, INTEREST_LABEL } from "@/lib/interests";
import { STORIES, type Story } from "@/lib/stories";
import { answerSummary, nextQuestion } from "@/lib/questions";
import type { Interest } from "@/types/program";
import type { QuestionId, UserProfile } from "@/types/subscription";
import BottomNav from "@/components/BottomNav";
import StoryStrip from "@/components/StoryStrip";
import QuestionCard from "@/components/QuestionCard";
import ProgramCard from "@/components/ProgramCard";

const COUNT = Object.fromEntries(
  INTERESTS.map((i) => [i.id, PROGRAMS.filter((p) => p.interests.includes(i.id)).length])
) as Record<Interest, number>;

const SHOWN = 4;

/**
 * 첫 화면. 다른 청년이 받는 혜택(예시)을 먼저 보여 주고, 관심사를 묻고,
 * 그 관심사의 혜택을 보여 준 다음 조건을 하나씩 물어 목록을 좁힌다.
 */
export default function Home() {
  const { profile, commit, mounted } = useProfile();
  const [skipped, setSkipped] = useState<QuestionId[]>([]);
  const [showAll, setShowAll] = useState(false);
  const feed = useRef<HTMLDivElement>(null);
  const ask = useRef<HTMLElement>(null);

  const picked = useMemo(() => (mounted ? profile.interests : []), [mounted, profile.interests]);
  const all = useMemo(() => matchPrograms(PROGRAMS, profile), [profile]);
  const mine = useMemo(
    () => all.filter((m) => m.program.interests.some((i) => picked.includes(i))),
    [all, picked]
  );

  // 화면을 옮길 곳. 상태가 화면에 반영된 뒤(effect)에 옮겨야 새로 생긴 구역의 위치가 맞다.
  const [jump, setJump] = useState<{ to: "feed" | "ask"; n: number } | null>(null);
  useEffect(() => {
    if (!jump) return;
    (jump.to === "feed" ? feed : ask).current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [jump]);
  const toFeed = () => setJump((j) => ({ to: "feed", n: (j?.n ?? 0) + 1 }));

  const toggle = (id: Interest) => {
    const adding = !picked.includes(id);
    commit({ interests: adding ? [...picked, id] : picked.filter((i) => i !== id) });
    if (adding) toFeed();
  };

  const pickStory = (s: Story) => {
    if (!picked.includes(s.interest)) commit({ interests: [...picked, s.interest] });
    toFeed();
  };

  // 답하면 아래 목록이 다시 정렬되면서 화면 위치가 튈 수 있어, 다음 질문을 화면 위쪽에 맞춘다.
  const toAsk = () => setJump((j) => ({ to: "ask", n: (j?.n ?? 0) + 1 }));

  const answer = (id: QuestionId) => (partial: Partial<UserProfile>) => {
    commit({ ...partial, answered: [...profile.answered.filter((q) => q !== id), id] });
    toAsk();
  };

  const question = nextQuestion(mine, skipped);
  // 받을 수 있어 보이는 것은 지금 신청할 수 있는 것부터 보여 준다.
  const good = mine
    .filter((m) => m.verdict === "가능" || m.verdict === "확인")
    .sort((a, b) => LIVE_ORDER[a.live] - LIVE_ORDER[b.live]);
  const pending = mine.filter((m) => m.verdict === "미정");
  const out = mine.length - good.length - pending.length;
  const summary = answerSummary(profile);

  // 고른 관심사의 사례를 앞에 둔다.
  const stories = useMemo(
    () => [...STORIES].sort((a, b) => Number(picked.includes(b.interest)) - Number(picked.includes(a.interest))),
    [picked]
  );
  const similar = STORIES.filter((s) => picked.includes(s.interest)).slice(0, 3);
  const pickedLabel = picked.length === 1 ? `${INTEREST_LABEL[picked[0]]}에` : "고른 관심사에";
  const query = picked.join(",");

  return (
    <div className="pb-24 [overflow-anchor:none]">
      {/* 1. 다른 청년이 받는 혜택 */}
      <header className="px-5 pt-12 pb-4">
        <p className="text-sm font-semibold text-toss-blue">청년 혜택 큐레이션</p>
        <h1 className="mt-1 text-[26px] font-bold leading-tight break-keep">
          다른 청년들은
          <br />
          이런 혜택을 받고 있어요
        </h1>
        <p className="mt-2 text-sm text-toss-gray-500 leading-relaxed break-keep">
          실제 제도의 조건과 금액으로 만든 예시예요. 옆으로 넘겨 보세요.
        </p>
      </header>
      <StoryStrip stories={stories} onPick={pickStory} />

      {/* 2. 관심사 */}
      <section className="px-5 pt-7">
        <h2 className="text-xl font-bold break-keep">요즘 가장 관심 있는 건 뭐예요?</h2>
        <p className="mt-1 text-sm text-toss-gray-500">여러 개를 골라도 돼요</p>
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          {INTERESTS.map((i) => {
            const on = picked.includes(i.id);
            return (
              <button
                key={i.id}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(i.id)}
                className={`flex flex-col items-start text-left p-3.5 rounded-2xl border-2 transition-colors ${
                  on ? "border-toss-blue bg-toss-blue-light" : "border-toss-gray-100 bg-white"
                }`}
              >
                <span className="text-xl" aria-hidden>
                  {i.icon}
                </span>
                <p className={`mt-1 text-[15px] font-bold break-keep ${on ? "text-toss-blue" : "text-toss-gray-900"}`}>
                  {i.label}
                </p>
                <p className="mt-0.5 text-xs text-toss-gray-500 break-keep">{i.hint}</p>
                <p className="mt-1.5 text-xs font-semibold text-toss-gray-700 tabular-nums">제도 {COUNT[i.id]}개</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. 고른 관심사의 혜택, 4. 조건 질문, 5. 내 목록 */}
      <div ref={feed} className="scroll-mt-4">
        {picked.length > 0 && (
          <>
            <section className="px-5 pt-9">
              <h2 className="text-xl font-bold leading-snug break-keep">
                {pickedLabel} 관심 있는 청년들은
                <br />
                이런 혜택을 받아요
              </h2>
              {similar.length > 0 && (
                <ul className="mt-4 space-y-2.5">
                  {similar.map((s) => (
                    <li key={s.program.id} className="p-3.5 rounded-2xl bg-toss-gray-50">
                      <p className="text-xs text-toss-gray-500 break-keep">
                        {s.who} · {s.detail}
                      </p>
                      <p className="mt-1 text-[15px] font-bold text-toss-gray-900 break-keep">{s.gets}</p>
                      <p className="mt-0.5 text-xs text-toss-gray-700">{s.program.name}</p>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 text-sm text-toss-gray-700 break-keep">
                이 관심사에 정리된 제도는 모두 <span className="font-bold text-toss-blue">{mine.length}개</span>예요.
                조건을 알려 주면 받을 수 있는 것만 골라 드려요.
              </p>
            </section>

            <section ref={ask} className="pt-6 scroll-mt-2">
              {summary.length > 0 && (
                <div className="px-5 pb-3 flex items-center gap-2">
                  <p className="flex-1 min-w-0 text-sm text-toss-gray-700 truncate">{summary.join(" · ")}</p>
                  <Link href="/settings" className="shrink-0 text-sm font-semibold text-toss-blue">
                    고치기
                  </Link>
                </div>
              )}
              {question ? (
                <QuestionCard
                  key={question.id}
                  id={question.id}
                  count={question.count}
                  onAnswer={answer(question.id)}
                  onSkip={() => {
                    setSkipped([...skipped, question.id]);
                    toAsk();
                  }}
                />
              ) : pending.length > 0 ? (
                <div className="mx-4 p-4 rounded-2xl bg-toss-gray-50 text-sm text-toss-gray-700 break-keep">
                  건너뛴 질문이 있어서 {pending.length}개는 아직 판정하지 못했어요.{" "}
                  <button type="button" onClick={() => setSkipped([])} className="font-semibold text-toss-blue">
                    이어서 답하기
                  </button>
                </div>
              ) : (
                <div className="mx-4 p-4 rounded-2xl bg-toss-blue-light text-sm text-toss-gray-900 break-keep">
                  알려 준 조건으로 모두 골랐어요. 관심사를 더 고르면 다른 혜택도 볼 수 있어요.
                </div>
              )}
            </section>

            <section className="pt-8">
              <div className="px-5 pb-3">
                <h2 className="text-xl font-bold break-keep">지금까지 고른 혜택</h2>
                <p className="mt-1 text-sm text-toss-gray-500 break-keep">
                  받을 수 있어 보이는 것 <span className="font-bold text-toss-blue">{good.length}개</span>
                  {pending.length > 0 && <>, 조건을 더 알려 주면 정해지는 것 {pending.length}개</>}
                  {out > 0 && <>, 맞지 않는 것 {out}개</>}
                </p>
              </div>

              {(showAll ? good : good.slice(0, SHOWN)).map((m) => (
                <ProgramCard key={m.program.id} match={m} />
              ))}
              {(showAll ? pending : pending.slice(0, Math.max(0, SHOWN - good.length) || 2)).map((m) => (
                <ProgramCard key={m.program.id} match={m} />
              ))}

              <div className="px-4 pt-1 space-y-2">
                {!showAll && good.length + pending.length > SHOWN && (
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="w-full py-3.5 rounded-2xl bg-toss-gray-100 text-sm font-semibold text-toss-gray-900"
                  >
                    {good.length + pending.length}개 모두 펼치기
                  </button>
                )}
                <Link
                  href={`/programs?i=${query}`}
                  className="block w-full py-3.5 rounded-2xl bg-toss-gray-100 text-center text-sm font-semibold text-toss-gray-900"
                >
                  국가, 서울시, 자치구로 나눠 보기
                </Link>
                {picked.includes("house") && (
                  <Link
                    href="/subscriptions"
                    className="block w-full py-3.5 rounded-2xl bg-toss-gray-100 text-center text-sm font-semibold text-toss-gray-900"
                  >
                    지금 접수 중인 청약 공고 보기
                  </Link>
                )}
              </div>
            </section>
          </>
        )}
      </div>

      <p className="px-5 pt-8 text-xs text-toss-gray-500 leading-relaxed break-keep">
        답한 내용은 이 기기에만 저장돼요. 최종 자격은 공고문과 담당 기관에서 확인해야 해요. 제도 내용은{" "}
        {PROGRAMS_CHECKED_AT}에 공식 누리집에서 확인한 것과 {GOV24_FETCHED_AT}에 정부24에서 가져온 것이에요.
      </p>
      <BottomNav />
    </div>
  );
}
