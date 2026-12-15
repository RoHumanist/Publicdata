"use client";

import { useState } from "react";
import type { ProgramMatch, LiveStatus } from "@/lib/match-programs";
import { QUESTIONS } from "@/lib/questions";
import type { ProgramLevel } from "@/types/program";

const LEVEL_COLORS: Record<ProgramLevel, string> = {
  국가: "bg-blue-50 text-blue-600",
  서울시: "bg-green-50 text-green-600",
  자치구: "bg-purple-50 text-purple-600",
};

const LIVE_COLORS: Record<LiveStatus, string> = {
  "접수 중": "bg-red-50 text-toss-red",
  "접수 예정": "bg-amber-50 text-amber-600",
  상시: "bg-toss-gray-100 text-toss-gray-700",
  "확인 필요": "bg-toss-gray-100 text-toss-gray-500",
  "올해 마감": "bg-toss-gray-100 text-toss-gray-500",
  "접수 끝남": "bg-toss-gray-100 text-toss-gray-500",
};

const md = (d: string) => `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}`;

export default function ProgramCard({ match }: { match: ProgramMatch }) {
  const [open, setOpen] = useState(false);
  const { program: p, verdict, reasons, checks, asks, live } = match;

  // 정부24에서 가져온 제도는 걸리는 조건이 없어도 "확인"까지만 판정한다. 그때는 말을 따로 쓴다.
  const sourceOnly = verdict === "확인" && p.source === "정부24" && !p.officialAt && checks.length === 1;

  const period =
    p.opens && p.deadline
      ? `접수 ${md(p.opens)} ~ ${md(p.deadline)}`
      : p.deadline
        ? `접수 ${md(p.deadline)}까지`
        : null;

  return (
    <article
      className={`mx-4 mb-3 rounded-2xl border border-toss-gray-100 ${
        verdict === "불가" ? "bg-toss-gray-50 opacity-70" : "bg-white shadow-sm"
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="w-full text-left p-4"
      >
        <div className="flex items-center justify-between mb-2.5 gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${LEVEL_COLORS[p.level]}`}>
              {p.level}
            </span>
            <span className="text-xs text-toss-gray-500 truncate">{p.need}</span>
          </div>
          <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${LIVE_COLORS[live]}`}>
            {live}
          </span>
        </div>

        <h3 className="text-[17px] font-bold leading-snug break-keep">{p.name}</h3>
        <p className={`text-sm text-toss-gray-700 mt-1.5 leading-relaxed break-keep ${open ? "" : "line-clamp-2"}`}>
          {p.benefit}
        </p>

        {period && live !== "접수 끝남" && (
          <p className="text-sm font-semibold text-toss-gray-900 mt-2">{period}</p>
        )}

        <div className="mt-3 text-sm">
          {verdict === "가능" && (
            <p className="font-semibold text-toss-blue">입력한 조건으로는 해당 가능</p>
          )}
          {sourceOnly && (
            <div>
              <p className="font-semibold text-toss-blue">답한 조건으로는 해당돼 보여요</p>
              <p className="text-toss-gray-500 mt-0.5 break-keep">
                정부24에 등록된 내용이라 세부 자격은 공식 페이지에서 확인해야 해요
              </p>
            </div>
          )}
          {verdict === "확인" && !sourceOnly && (
            <div>
              <p className="font-semibold text-amber-600">확인이 필요한 조건이 있어요</p>
              <p className="text-toss-gray-700 mt-0.5 break-keep">{checks[0]}</p>
            </div>
          )}
          {verdict === "미정" && (
            <p className="text-toss-gray-700 break-keep">
              <span className="font-semibold text-toss-gray-900">조건을 더 알려 주면 판정해요</span>
              {" · "}
              {asks.map((q) => QUESTIONS[q].short).join(", ")}
            </p>
          )}
          {verdict === "불가" && (
            <p className="text-toss-gray-700 break-keep">
              <span className="font-semibold text-toss-red">조건이 맞지 않아요</span>
              {" · "}
              {reasons.join(", ")}
            </p>
          )}
        </div>
      </button>

      {open && (
        <div className="px-4 pb-4 -mt-1 space-y-3 text-sm">
          <Field label="운영 기관" text={p.agency} />
          <Field label="대상" text={p.target} pre />
          <Field label="신청" text={p.how} />
          <Field label="지금 상태" text={p.statusText} />

          {(checks.length > 0 || p.notes.length > 0) && (
            <div>
              <p className="text-xs font-bold text-toss-gray-500 mb-1">신청 전에 확인할 것</p>
              <ul className="space-y-1">
                {[...checks, ...p.notes].map((n) => (
                  <li key={n} className="text-toss-gray-700 leading-relaxed break-keep pl-3 relative">
                    <span className="absolute left-0 top-[0.55em] w-1 h-1 rounded-full bg-toss-gray-300" />
                    {n}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            {p.links.map((l) => (
              <a
                key={l.url}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl bg-toss-blue-light text-toss-blue text-sm font-semibold"
              >
                {l.label} 열기
              </a>
            ))}
          </div>
          <p className="text-xs text-toss-gray-500 break-keep">
            {p.source === "정부24" && !p.officialAt
              ? `정부24 공공서비스 정보를 ${p.checkedAt}에 가져온 내용이에요${
                  p.sourceUpdated ? ` (정부24 수정일 ${p.sourceUpdated})` : ""
                }. 공식 누리집과 다를 수 있어요.`
              : `${p.officialAt ?? p.checkedAt}에 공식 페이지에서 확인한 내용이에요.`}
          </p>
        </div>
      )}
    </article>
  );
}

function Field({ label, text, pre }: { label: string; text: string; pre?: boolean }) {
  return (
    <div>
      <p className="text-xs font-bold text-toss-gray-500 mb-0.5">{label}</p>
      <p className={`text-toss-gray-900 leading-relaxed break-keep ${pre ? "whitespace-pre-line" : ""}`}>{text}</p>
    </div>
  );
}
