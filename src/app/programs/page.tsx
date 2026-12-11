"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/lib/filter-context";
import { DISTRICTS, GOV24_FETCHED_AT, PROGRAMS, PROGRAMS_CHECKED_AT } from "@/lib/programs";
import { matchPrograms } from "@/lib/match-programs";
import { INTERESTS } from "@/lib/interests";
import type { Interest, ProgramLevel } from "@/types/program";
import BottomNav from "@/components/BottomNav";
import ProgramCard from "@/components/ProgramCard";

const LEVELS: (ProgramLevel | "전체")[] = ["전체", "국가", "서울시", "자치구"];
const IDS = INTERESTS.map((i) => i.id);

export default function ProgramsPage() {
  const { profile, mounted } = useProfile();
  const [level, setLevel] = useState<ProgramLevel | "전체">("전체");
  const [picked, setPicked] = useState<Interest[]>([]);
  const [showAll, setShowAll] = useState(false);

  // 첫 화면에서 넘어올 때 고른 관심사를 주소(?i=job,campus)로 받는다.
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("i") ?? "";
    const fromUrl = raw.split(",").filter((v): v is Interest => (IDS as string[]).includes(v));
    if (fromUrl.length > 0) setPicked(fromUrl);
  }, []);

  const all = useMemo(() => matchPrograms(PROGRAMS, profile), [profile]);

  const inInterest = all.filter(
    (m) => picked.length === 0 || m.program.interests.some((i) => picked.includes(i))
  );
  const inLevel = inInterest.filter((m) => level === "전체" || m.program.level === level);
  const shown = inLevel.filter((m) => showAll || m.verdict !== "불가");

  const count = (l: ProgramLevel | "전체") =>
    inInterest.filter((m) => (l === "전체" || m.program.level === l) && m.verdict !== "불가").length;
  const possible = inLevel.filter((m) => m.verdict === "가능").length;
  const toCheck = inLevel.filter((m) => m.verdict === "확인").length;
  const pending = inLevel.filter((m) => m.verdict === "미정").length;
  const hidden = inLevel.length - possible - toCheck - pending;

  const toggle = (id: Interest) =>
    setPicked(picked.includes(id) ? picked.filter((i) => i !== id) : [...picked, id]);

  return (
    <div className="pb-24">
      <header className="sticky top-0 z-40 bg-white px-5 pt-14 pb-3">
        <h1 className="text-2xl font-bold">혜택</h1>
        <p className="text-sm text-toss-gray-500 mt-1">국가, 서울시, 자치구로 나눠 본 청년 혜택이에요</p>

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

        <div className="flex gap-2 mt-3 -mx-5 px-5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            onClick={() => setPicked([])}
            className={`shrink-0 px-3 py-1.5 rounded-full text-sm transition-colors ${
              picked.length === 0 ? "bg-toss-blue text-white font-semibold" : "bg-toss-gray-100 text-toss-gray-700"
            }`}
          >
            전체
          </button>
          {INTERESTS.map((i) => (
            <button
              key={i.id}
              aria-pressed={picked.includes(i.id)}
              onClick={() => toggle(i.id)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-sm transition-colors ${
                picked.includes(i.id) ? "bg-toss-blue text-white font-semibold" : "bg-toss-gray-100 text-toss-gray-700"
              }`}
            >
              {i.label}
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
          <div className="px-5 pt-3 pb-3 flex items-start justify-between gap-3">
            <p className="text-sm text-toss-gray-500 break-keep">
              해당 가능 <span className="font-bold text-toss-blue">{possible}개</span>
              {toCheck > 0 && <>, 확인 필요 {toCheck}개</>}
              {pending > 0 && <>, 조건을 더 알려 주면 정해지는 것 {pending}개</>}
            </p>
            {hidden > 0 && (
              <button onClick={() => setShowAll(!showAll)} className="shrink-0 text-sm text-toss-gray-700 underline underline-offset-2">
                {showAll ? "맞지 않는 것 숨기기" : `맞지 않는 ${hidden}개도 보기`}
              </button>
            )}
          </div>

          {pending > 0 && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-toss-blue-light text-sm text-toss-gray-900 break-keep">
              아직 답하지 않은 조건이 있어요.{" "}
              <Link href="/" className="text-toss-blue font-semibold">
                홈에서 이어서 답하기
              </Link>
            </div>
          )}

          {level === "자치구" && (
            <div className="mx-4 mb-3 p-3 rounded-xl bg-toss-gray-100 text-sm text-toss-gray-700 break-keep">
              자치구는 {DISTRICTS.join(", ")}만 다뤄요. 강남구는 구청 누리집에서, 서초구와 송파구, 마포구는
              정부24에서 가져온 제도예요.
            </div>
          )}

          {shown.length > 0 ? (
            shown.map((m) => <ProgramCard key={m.program.id} match={m} />)
          ) : (
            <div className="flex flex-col items-center py-16 text-toss-gray-500">
              <p className="text-base font-medium">조건에 맞는 혜택이 없어요</p>
              <p className="text-sm mt-1">분류를 바꾸거나 내 조건을 확인해 보세요</p>
            </div>
          )}

          <div className="px-4 pt-1">
            <Link
              href="/subscriptions"
              className="block w-full py-3.5 rounded-2xl bg-toss-gray-100 text-center text-sm font-semibold text-toss-gray-900"
            >
              지금 접수 중인 청약 공고 보기
            </Link>
          </div>

          <p className="px-5 pt-4 text-xs text-toss-gray-500 leading-relaxed break-keep">
            답한 조건으로 거른 결과예요. 최종 자격은 공고문과 담당 기관에서 확인해야 해요. 제도 내용은{" "}
            {PROGRAMS_CHECKED_AT}에 공식 누리집에서 확인한 것과 {GOV24_FETCHED_AT}에 정부24에서 가져온 것이고,
            그 뒤에 바뀌었을 수 있어요.
          </p>
        </>
      )}
      <BottomNav />
    </div>
  );
}
