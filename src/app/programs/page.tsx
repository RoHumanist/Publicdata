"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/lib/filter-context";
import { PROGRAMS, PROGRAMS_CHECKED_AT } from "@/lib/programs";
import { matchPrograms } from "@/lib/match-programs";
import type { ProgramLevel, ProgramNeed } from "@/types/program";
import BottomNav from "@/components/BottomNav";
import ProgramCard from "@/components/ProgramCard";

const LEVELS: (ProgramLevel | "전체")[] = ["전체", "국가", "서울시", "자치구"];
const NEEDS: (ProgramNeed | "전체")[] = [
  "전체",
  "월세와 현금",
  "대출과 보증",
  "공공임대와 청약",
  "계약 안전",
  "생활과 안전",
  "세금",
];

export default function ProgramsPage() {
  const { profile, mounted } = useProfile();
  const [level, setLevel] = useState<ProgramLevel | "전체">("전체");
  const [need, setNeed] = useState<ProgramNeed | "전체">("전체");
  const [showAll, setShowAll] = useState(false);

  const all = useMemo(() => matchPrograms(PROGRAMS, profile), [profile]);

  const inLevel = all.filter((m) => level === "전체" || m.program.level === level);
  const inNeed = inLevel.filter((m) => need === "전체" || m.program.need === need);
  const shown = inNeed.filter((m) => showAll || m.verdict !== "불가");

  const count = (l: ProgramLevel | "전체") =>
    all.filter((m) => (l === "전체" || m.program.level === l) && m.verdict !== "불가").length;
  const possible = inNeed.filter((m) => m.verdict === "가능").length;
  const toCheck = inNeed.filter((m) => m.verdict === "확인").length;
  const hidden = inNeed.length - possible - toCheck;

  return (
    <div className="pb-24">
      <header className="sticky top-0 z-40 bg-white px-5 pt-14 pb-3">
        <h1 className="text-2xl font-bold">지원 제도</h1>
        <p className="text-sm text-toss-gray-500 mt-1">
          내 조건으로 고른 국가, 서울시, 자치구 지원이에요
        </p>

        <div className="flex gap-1 mt-4 p-1 rounded-xl bg-toss-gray-100" role="tablist">
          {LEVELS.map((l) => (
            <button
              key={l}
              role="tab"
              aria-selected={level === l}
              onClick={() => setLevel(l)}
              className={`flex-1 py-2 rounded-lg text-sm transition-colors ${
                level === l ? "bg-white font-bold text-toss-black shadow-sm" : "text-toss-gray-500"
              }`}
            >
              {l}
              {mounted && <span className="ml-1 text-xs tabular-nums">{count(l)}</span>}
            </button>
          ))}
        </div>

        <div className="flex gap-2 mt-3 -mx-5 px-5 overflow-x-auto">
          {NEEDS.map((n) => (
            <button
              key={n}
              onClick={() => setNeed(n)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-sm transition-colors ${
                need === n ? "bg-toss-blue text-white font-semibold" : "bg-toss-gray-100 text-toss-gray-700"
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      </header>

      {!mounted ? (
        <div className="flex justify-center py-20">
          <div className="w-8 h-8 border-3 border-toss-blue border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="px-5 pt-3 pb-3 flex items-center justify-between gap-3">
            <p className="text-sm text-toss-gray-500">
              해당 가능 <span className="font-bold text-toss-blue">{possible}개</span>
              {toCheck > 0 && <>, 확인 필요 {toCheck}개</>}
            </p>
            {hidden > 0 && (
              <button onClick={() => setShowAll(!showAll)} className="shrink-0 text-sm text-toss-gray-700 underline underline-offset-2">
                {showAll ? "맞지 않는 것 숨기기" : `맞지 않는 ${hidden}개도 보기`}
              </button>
            )}
          </div>

          {level === "자치구" && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-toss-gray-100 text-sm text-toss-gray-700 break-keep">
              자치구는 지금 관악구와 강남구만 정리되어 있어요.
              {!profile.district && (
                <>
                  {" "}
                  <Link href="/settings" className="text-toss-blue font-semibold">
                    내 조건
                  </Link>
                  에 사는 구를 넣으면 맞는 것만 골라 드려요.
                </>
              )}
            </div>
          )}

          {shown.length > 0 ? (
            shown.map((m) => <ProgramCard key={m.program.id} match={m} />)
          ) : (
            <div className="flex flex-col items-center py-16 text-toss-gray-500">
              <p className="text-base font-medium">조건에 맞는 제도가 없어요</p>
              <p className="text-sm mt-1">분류를 바꾸거나 내 조건을 확인해 보세요</p>
            </div>
          )}

          <p className="px-5 pt-2 text-xs text-toss-gray-500 leading-relaxed break-keep">
            입력한 조건으로 거른 결과예요. 최종 자격은 공고문과 담당 기관에서 확인해야 해요. 제도 내용은{" "}
            {PROGRAMS_CHECKED_AT}에 공식 누리집에서 확인한 것이고, 그 뒤에 바뀌었을 수 있어요.
          </p>
        </>
      )}
      <BottomNav />
    </div>
  );
}
