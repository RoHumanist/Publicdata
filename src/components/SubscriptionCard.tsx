"use client";

import Link from "next/link";
import type { MatchResult } from "@/lib/match";
import { formatPrice, dDay, formatDate } from "@/lib/format";

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  민간분양: { bg: "bg-blue-50", text: "text-blue-600" },
  공공분양: { bg: "bg-green-50", text: "text-green-600" },
  신혼희망타운: { bg: "bg-pink-50", text: "text-pink-600" },
  청년특별공급: { bg: "bg-purple-50", text: "text-purple-600" },
  행복주택: { bg: "bg-amber-50", text: "text-amber-600" },
  국민임대: { bg: "bg-teal-50", text: "text-teal-600" },
  장기전세: { bg: "bg-cyan-50", text: "text-cyan-600" },
  오피스텔: { bg: "bg-gray-100", text: "text-gray-600" },
  민간임대: { bg: "bg-indigo-50", text: "text-indigo-600" },
  무순위: { bg: "bg-orange-50", text: "text-orange-600" },
};

/** 한국 시간 기준 오늘 (YYYY-MM-DD) */
function todayKst(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export default function SubscriptionCard({ result }: { result: MatchResult }) {
  const { sub, eligible, reasons } = result;

  const startDate =
    sub.schedule.applyStartDate ??
    sub.schedule.specialStartDate ??
    sub.schedule.firstPriorityDate;
  const endDate = sub.schedule.applyEndDate ?? startDate;
  const today = todayKst();
  const isApplying = !!startDate && !!endDate && startDate <= today && today <= endDate;
  const nextDate = isApplying ? endDate : startDate ?? sub.schedule.resultDate;

  // 값이 없는(0) 주택형은 범위 계산에서 뺀다
  const prices = sub.units.map((u) => u.price).filter((p) => p > 0);
  const areas = sub.units.map((u) => u.area).filter((a) => a > 0);
  const minPrice = prices.length ? Math.min(...prices) : 0;
  const maxPrice = prices.length ? Math.max(...prices) : 0;
  const minArea = areas.length ? Math.min(...areas) : 0;
  const maxArea = areas.length ? Math.max(...areas) : 0;

  const color = TYPE_COLORS[sub.type] ?? TYPE_COLORS.오피스텔;

  return (
    <Link href={`/subscriptions/${sub.id}`}>
      <article
        className={`mx-4 mb-3 p-4 rounded-2xl border transition-colors active:scale-[0.98] ${
          eligible
            ? "bg-white border-toss-gray-100 shadow-sm"
            : "bg-toss-gray-50 border-toss-gray-100 opacity-70"
        }`}
      >
        {/* 상단: 유형 + D-day */}
        <div className="flex items-center justify-between mb-2.5">
          <div className="flex items-center gap-1.5">
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${color.bg} ${color.text}`}>
              {sub.type}
            </span>
            {sub.category && sub.category !== sub.type && (
              <span className="text-xs px-2 py-1 rounded-full bg-toss-gray-100 text-toss-gray-700">
                {sub.category}
              </span>
            )}
            {!eligible && (
              <span className="text-xs px-2 py-1 rounded-full bg-toss-red/10 text-toss-red font-medium">
                조건 불일치
              </span>
            )}
          </div>
          {nextDate && (
            <span className={`text-sm font-bold ${eligible ? "text-toss-blue" : "text-toss-gray-500"}`}>
              {isApplying ? `접수중 · 마감 ${dDay(nextDate)}` : dDay(nextDate)}
            </span>
          )}
        </div>

        {/* 단지명 + 지역 */}
        <h3 className="text-lg font-bold text-toss-black leading-tight">{sub.name}</h3>
        <p className="text-sm text-toss-gray-500 mt-0.5">{sub.region} · {sub.totalUnits.toLocaleString()}세대</p>

        {/* 핵심 정보 그리드 */}
        <div className="grid grid-cols-3 gap-3 mt-3 pt-3 border-t border-toss-gray-100">
          <InfoCell
            label={sub.type === "민간임대" ? "공급금액" : "분양가"}
            value={
              minPrice === 0
                ? "공고 확인"
                : minPrice === maxPrice
                ? formatPrice(minPrice)
                : `${formatPrice(minPrice)}~`
            }
          />
          <InfoCell
            label="면적"
            value={
              minArea === 0
                ? "-"
                : Math.floor(minArea) === Math.floor(maxArea)
                ? `${Math.floor(minArea)}㎡`
                : `${Math.floor(minArea)}~${Math.floor(maxArea)}㎡`
            }
          />
          <InfoCell
            label={isApplying ? "접수 마감" : "접수 시작"}
            value={nextDate ? formatDate(nextDate).replace(/\s*\(.\)/, "") : "-"}
          />
        </div>

        {/* 불가 사유 (비적격일 때만) */}
        {!eligible && reasons.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t border-toss-gray-100">
            <p className="text-xs text-toss-gray-500">
              {reasons.slice(0, 2).join(" · ")}
              {reasons.length > 2 && ` 외 ${reasons.length - 2}건`}
            </p>
          </div>
        )}
      </article>
    </Link>
  );
}

function InfoCell({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-toss-gray-500">{label}</p>
      <p className="text-sm font-semibold text-toss-gray-900 mt-0.5">{value}</p>
    </div>
  );
}
