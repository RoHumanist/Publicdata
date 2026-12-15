"use client";

import type { Story } from "@/lib/stories";
import type { ProgramLevel } from "@/types/program";
import { TRACK_LABEL } from "@/lib/tracks";

const LEVEL_COLORS: Record<ProgramLevel, string> = {
  국가: "bg-blue-50 text-blue-600",
  서울시: "bg-green-50 text-green-600",
  자치구: "bg-purple-50 text-purple-600",
};

/** 옆으로 넘겨 보는 사례 카드. 누르면 그 사례의 갈래(대학생, 창업, 도전)를 고른다. */
export default function StoryStrip({
  stories,
  onPick,
}: {
  stories: Story[];
  onPick: (s: Story) => void;
}) {
  return (
    <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {stories.map((s) => (
        <button
          key={`${s.track}-${s.program.id}`}
          type="button"
          onClick={() => onPick(s)}
          className="snap-start shrink-0 w-[72%] max-w-[300px] flex flex-col items-start text-left p-4 rounded-2xl bg-white border border-toss-gray-100 shadow-sm active:bg-toss-gray-50"
        >
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-toss-gray-100 text-toss-gray-600">
              예시
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-toss-blue-light text-toss-blue">
              {TRACK_LABEL[s.track]}
            </span>
            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${LEVEL_COLORS[s.program.level]}`}>
              {s.program.level}
            </span>
          </div>
          <p className="mt-3 text-[15px] font-bold leading-snug break-keep">{s.who}</p>
          <p className="mt-0.5 text-xs text-toss-gray-500 break-keep">{s.detail}</p>
          <p className="mt-3 text-[17px] font-bold text-toss-blue leading-snug break-keep">{s.gets}</p>
          <p className="mt-auto pt-1.5 max-w-full text-xs text-toss-gray-700 truncate">{s.program.name}</p>
        </button>
      ))}
    </div>
  );
}
