"use client";

import { useState } from "react";
import type { AgendaItem, AgendaKind } from "@/lib/agenda";
import { agendaToIcs } from "@/lib/ics";

const CHIP: Record<AgendaKind, string> = {
  now: "bg-red-50 text-toss-red",
  soon: "bg-amber-50 text-amber-600",
  announced: "bg-amber-50 text-amber-600",
  cycle: "bg-toss-gray-100 text-toss-gray-700",
};

const SHOWN = 4;

/** 챙길 일. 사용자가 찾기 전에 앱이 먼저 시기와 준비물을 말한다. */
export default function AgendaSection({ items }: { items: AgendaItem[] }) {
  const [all, setAll] = useState(false);
  if (items.length === 0) return null;

  const guessed = items.some((i) => i.kind === "cycle");

  const download = () => {
    const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
    const url = URL.createObjectURL(new Blob([agendaToIcs(items, stamp)], { type: "text/calendar;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "청년정책_일정.ics";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="px-5 pt-9">
      <h2 className="text-xl font-bold leading-snug break-keep">
        지금 챙기면 좋은 것 <span className="text-toss-blue">{items.length}개</span>
      </h2>
      <p className="mt-1 text-sm text-toss-gray-500 break-keep">신청 시기가 가까운 순서예요. 이런 것들을 해 볼 수 있어요.</p>

      <ol className="mt-4 space-y-2.5">
        {(all ? items : items.slice(0, SHOWN)).map((item) => {
          const p = item.match.program;
          return (
            <li key={p.id} className="p-3.5 rounded-2xl border border-toss-gray-100 bg-white shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${CHIP[item.kind]}`}>
                  {item.when}
                </span>
                {item.kind === "cycle" && <span className="text-xs text-toss-gray-500">지난해 기준</span>}
              </div>
              <h3 className="mt-2 text-[15px] font-bold leading-snug text-toss-gray-900 break-keep">{p.name}</h3>
              <p className="mt-1 text-sm text-toss-gray-700 leading-relaxed break-keep">{item.line}</p>
              {item.prepare.length > 0 && (
                <div className="mt-2.5 p-3 rounded-xl bg-toss-gray-50">
                  <p className="text-xs font-semibold text-toss-gray-700">미리 준비할 것</p>
                  <ul className="mt-1 space-y-1 list-disc pl-4 marker:text-toss-gray-500">
                    {item.prepare.map((text) => (
                      <li key={text} className="text-[13px] text-toss-gray-700 leading-relaxed break-keep">
                        {text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {p.links[0] && (
                <a
                  href={p.links[0].url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2.5 inline-block text-[13px] font-semibold text-toss-blue"
                >
                  {p.links[0].label} 보기
                </a>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-3 space-y-2">
        {!all && items.length > SHOWN && (
          <button
            type="button"
            onClick={() => setAll(true)}
            className="w-full py-3.5 rounded-2xl bg-toss-gray-100 text-sm font-semibold text-toss-gray-900"
          >
            {items.length}개 모두 보기
          </button>
        )}
        <button
          type="button"
          onClick={download}
          className="w-full py-3.5 rounded-2xl bg-toss-blue text-sm font-semibold text-white"
        >
          이 일정을 내 캘린더에 넣기
        </button>
      </div>
      <p className="mt-2.5 text-xs text-toss-gray-500 leading-relaxed break-keep">
        캘린더에 넣어 두면 날짜를 놓치지 않아요. 알림이 울리는지는 쓰는 캘린더 앱의 설정을 따라요.
        {guessed && " \"지난해 기준\"은 지난 모집 날짜로 가늠한 시기라서, 실제 일정은 공고로 확인해야 해요."}
      </p>
    </section>
  );
}
