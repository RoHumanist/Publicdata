"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useProfile } from "@/lib/filter-context";
import { PROGRAMS } from "@/lib/programs";
import { matchPrograms } from "@/lib/match-programs";
import type { ProgramLevel } from "@/types/program";

const LEVELS: ProgramLevel[] = ["국가", "서울시", "자치구"];
const md = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}`;

/** 홈 화면에 보여 주는 지원 제도 요약 */
export default function ProgramSummary() {
  const { profile } = useProfile();
  const all = useMemo(() => matchPrograms(PROGRAMS, profile), [profile]);

  const ok = all.filter((m) => m.verdict !== "불가");
  const dated = ok.filter((m) => m.live === "접수 중" || m.live === "접수 예정").slice(0, 3);

  return (
    <section className="mx-4 mb-4 p-4 rounded-2xl bg-white border border-toss-gray-100 shadow-sm">
      <div className="flex items-baseline justify-between">
        <h2 className="text-base font-bold">내 조건에 맞는 지원 제도</h2>
        <Link href="/programs" className="text-sm text-toss-blue font-semibold">
          전체 보기
        </Link>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3">
        {LEVELS.map((l) => (
          <div key={l} className="rounded-xl bg-toss-gray-50 py-2.5 text-center">
            <p className="text-xs text-toss-gray-500">{l}</p>
            <p className="text-lg font-bold tabular-nums mt-0.5">
              {ok.filter((m) => m.program.level === l).length}
              <span className="text-sm font-medium text-toss-gray-500">개</span>
            </p>
          </div>
        ))}
      </div>

      {dated.length > 0 && (
        <ul className="mt-3 space-y-2">
          {dated.map((m) => (
            <li key={m.program.id} className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate text-toss-gray-900">{m.program.name}</span>
              <span className={`shrink-0 font-semibold ${m.live === "접수 중" ? "text-toss-red" : "text-amber-600"}`}>
                {m.program.opens && m.live === "접수 예정"
                  ? `${md(m.program.opens)} 접수 시작`
                  : m.program.deadline
                    ? `${md(m.program.deadline)} 마감`
                    : m.live}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
