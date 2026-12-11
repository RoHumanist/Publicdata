"use client";

import { useState, type ReactNode } from "react";
import { QUESTIONS } from "@/lib/questions";
import { DISTRICTS } from "@/lib/programs";
import type { Housing, QuestionId, UserProfile, Work } from "@/types/subscription";

const SEOUL_DISTRICTS = [
  "강남구", "강동구", "강북구", "강서구", "관악구", "광진구", "구로구", "금천구",
  "노원구", "도봉구", "동대문구", "동작구", "마포구", "서대문구", "서초구",
  "성동구", "성북구", "송파구", "양천구", "영등포구", "용산구", "은평구", "종로구", "중구", "중랑구",
];
const OTHER_DISTRICTS = SEOUL_DISTRICTS.filter((d) => !DISTRICTS.includes(d));

const WORKS: { value: Work; label: string }[] = [
  { value: "학생", label: "학생이에요" },
  { value: "미취업", label: "구직 중이에요" },
  { value: "근로", label: "일하고 있어요" },
];
const HOUSINGS: { value: Housing; label: string }[] = [
  { value: "월세", label: "월세" },
  { value: "전세", label: "전세" },
  { value: "가족과 거주", label: "가족 집" },
  { value: "자가", label: "자가" },
];

interface Props {
  id: QuestionId;
  /** 이 질문에 답하면 판정이 나아가는 제도 수 */
  count: number;
  onAnswer: (partial: Partial<UserProfile>) => void;
  onSkip: () => void;
}

/**
 * 조건을 하나씩 묻는 카드. 답하기 전에는 아무 값도 골라 두지 않는다.
 * 기본값을 미리 넣어 두면 읽지 않고 넘긴 사람의 조건이 틀리게 저장된다.
 */
export default function QuestionCard({ id, count, onAnswer, onSkip }: Props) {
  return (
    <div className="mx-4 p-5 rounded-2xl bg-toss-blue-light">
      <p className="text-xs font-semibold text-toss-blue">답하면 제도 {count}개의 판정이 나아가요</p>
      <h3 className="mt-1 text-xl font-bold leading-snug">{QUESTIONS[id].title}</h3>
      <div className="mt-4">
        {id === "age" && <AgeInput onAnswer={onAnswer} />}
        {id === "where" && <WhereInput onAnswer={onAnswer} />}
        {id === "work" && (
          <div className="flex flex-col gap-2">
            {WORKS.map((w) => (
              <Choice key={w.value} label={w.label} onClick={() => onAnswer({ work: w.value })} />
            ))}
          </div>
        )}
        {id === "home" && <HomeInput onAnswer={onAnswer} />}
        {id === "income" && <IncomeInput onAnswer={onAnswer} />}
        {id === "own" && <OwnInput onAnswer={onAnswer} />}
        {id === "account" && <AccountInput onAnswer={onAnswer} />}
      </div>
      <button type="button" onClick={onSkip} className="mt-3 w-full py-2 text-sm text-toss-gray-600 font-medium">
        나중에 답할게요
      </button>
    </div>
  );
}

type Answer = { onAnswer: (partial: Partial<UserProfile>) => void };

function AgeInput({ onAnswer }: Answer) {
  const [v, setV] = useState("");
  const age = Number(v);
  const ok = Number.isInteger(age) && age >= 14 && age <= 99;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onAnswer({ age });
      }}
    >
      <div className="flex items-center gap-2">
        <span className="text-sm text-toss-gray-700">만</span>
        <input
          type="number"
          inputMode="numeric"
          value={v}
          onChange={(e) => setV(e.target.value)}
          placeholder="27"
          aria-label="만 나이"
          className="w-24 text-center text-2xl font-bold rounded-xl border-2 border-white bg-white py-2 placeholder:font-medium placeholder:text-toss-gray-300 focus:outline-none focus:border-toss-blue"
        />
        <span className="text-base text-toss-gray-700 font-medium">세</span>
      </div>
      <Submit ok={ok} />
    </form>
  );
}

function WhereInput({ onAnswer }: Answer) {
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {DISTRICTS.map((d) => (
          <Choice key={d} label={`서울 ${d}`} onClick={() => onAnswer({ livesInSeoul: true, district: d })} />
        ))}
      </div>
      <select
        defaultValue=""
        aria-label="서울의 다른 구"
        onChange={(e) => e.target.value && onAnswer({ livesInSeoul: true, district: e.target.value })}
        className="w-full py-3.5 px-4 rounded-xl bg-white text-[15px] font-semibold text-toss-gray-900 focus:outline-none"
      >
        <option value="">서울의 다른 구 고르기</option>
        {OTHER_DISTRICTS.map((d) => (
          <option key={d} value={d}>
            {d}
          </option>
        ))}
      </select>
      <Choice label="서울 밖에 살아요" onClick={() => onAnswer({ livesInSeoul: false, district: "" })} />
    </div>
  );
}

function HomeInput({ onAnswer }: Answer) {
  const [solo, setSolo] = useState<boolean | null>(null);
  const [housing, setHousing] = useState<Housing | null>(null);
  const [deposit, setDeposit] = useState("");
  const [rent, setRent] = useState("");
  const renting = housing === "월세" || housing === "전세";
  const ok =
    solo !== null &&
    housing !== null &&
    (!renting || deposit !== "") &&
    (housing !== "월세" || rent !== "");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || solo === null || housing === null) return;
        onAnswer({
          isSolo: solo,
          housing,
          rentDeposit: renting ? Number(deposit) || 0 : 0,
          monthlyRent: housing === "월세" ? Number(rent) || 0 : 0,
        });
      }}
    >
      <Pills
        label="누구와 살아요?"
        options={[
          { label: "혼자 살아요", selected: solo === true, onClick: () => setSolo(true) },
          { label: "같이 살아요", selected: solo === false, onClick: () => setSolo(false) },
        ]}
      />
      <Pills
        label="사는 집은요?"
        options={HOUSINGS.map((h) => ({
          label: h.label,
          selected: housing === h.value,
          onClick: () => setHousing(h.value),
        }))}
      />
      {renting && <Amount label="보증금" value={deposit} onChange={setDeposit} placeholder="1000" />}
      {housing === "월세" && <Amount label="월세" value={rent} onChange={setRent} placeholder="50" />}
      <Submit ok={ok} />
    </form>
  );
}

function IncomeInput({ onAnswer }: Answer) {
  const [income, setIncome] = useState("");
  const [assets, setAssets] = useState("");
  const ok = income !== "" && assets !== "";
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ok) onAnswer({ monthlyIncome: Number(income) || 0, totalAssets: Number(assets) || 0 });
      }}
    >
      <Amount label="월소득 (세전)" value={income} onChange={setIncome} placeholder="250" />
      <Amount label="총자산 (대략)" value={assets} onChange={setAssets} placeholder="2000" />
      <p className="text-xs text-toss-gray-600 break-keep">
        소득이 없으면 0을 넣어 주세요. 이 기기에만 저장돼요.
      </p>
      <Submit ok={ok} />
    </form>
  );
}

function OwnInput({ onAnswer }: Answer) {
  const [homeless, setHomeless] = useState<boolean | null>(null);
  const [never, setNever] = useState<boolean | null>(null);
  const [married, setMarried] = useState<boolean | null>(null);
  const ok = homeless !== null && married !== null && (homeless === false || never !== null);
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok || homeless === null || married === null) return;
        onAnswer({ isHomeless: homeless, isFirstTimeBuyer: homeless && never === true, isMarried: married });
      }}
    >
      <Pills
        label="내 이름으로 된 집이 있어요?"
        options={[
          { label: "없어요", selected: homeless === true, onClick: () => setHomeless(true) },
          { label: "있어요", selected: homeless === false, onClick: () => setHomeless(false) },
        ]}
      />
      {homeless && (
        <Pills
          label="예전에 집을 가진 적은요?"
          options={[
            { label: "없어요", selected: never === true, onClick: () => setNever(true) },
            { label: "있었어요", selected: never === false, onClick: () => setNever(false) },
          ]}
        />
      )}
      <Pills
        label="결혼했어요?"
        options={[
          { label: "미혼", selected: married === false, onClick: () => setMarried(false) },
          { label: "기혼", selected: married === true, onClick: () => setMarried(true) },
        ]}
      />
      <Submit ok={ok} />
    </form>
  );
}

function AccountInput({ onAnswer }: Answer) {
  const [has, setHas] = useState<boolean | null>(null);
  const [months, setMonths] = useState("");
  const [payments, setPayments] = useState("");
  const ok = has === false || (has === true && months !== "" && payments !== "");
  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ok) return;
        onAnswer(
          has
            ? { hasAccount: true, accountMonths: Number(months) || 0, accountPayments: Number(payments) || 0 }
            : { hasAccount: false, accountMonths: 0, accountPayments: 0 }
        );
      }}
    >
      <Pills
        label="주택청약 통장"
        options={[
          { label: "있어요", selected: has === true, onClick: () => setHas(true) },
          { label: "없어요", selected: has === false, onClick: () => setHas(false) },
        ]}
      />
      {has && (
        <>
          <Amount label="가입 기간" value={months} onChange={setMonths} placeholder="24" unit="개월" />
          <Amount label="납입 횟수" value={payments} onChange={setPayments} placeholder="24" unit="회" />
        </>
      )}
      <Submit ok={ok} />
    </form>
  );
}

/* ── 공용 ── */

function Choice({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full py-3.5 px-4 rounded-xl bg-white text-[15px] font-semibold text-toss-gray-900 text-left active:bg-toss-gray-100"
    >
      {label}
    </button>
  );
}

function Pills({
  label,
  options,
}: {
  label: string;
  options: { label: string; selected: boolean; onClick: () => void }[];
}) {
  return (
    <div>
      <p className="text-sm text-toss-gray-700 mb-1.5">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.label}
            type="button"
            aria-pressed={o.selected}
            onClick={o.onClick}
            className={`px-4 py-2.5 rounded-full text-sm font-semibold border-2 transition-colors ${
              o.selected ? "border-toss-blue bg-toss-blue text-white" : "border-white bg-white text-toss-gray-700"
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Amount({
  label,
  value,
  onChange,
  placeholder,
  unit = "만원",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  unit?: string;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-sm text-toss-gray-700">{label}</span>
      <span className="flex items-center gap-2">
        <input
          type="number"
          inputMode="numeric"
          min={0}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-28 px-3 py-2.5 rounded-xl border-2 border-white bg-white text-sm text-right font-semibold placeholder:font-normal placeholder:text-toss-gray-300 focus:outline-none focus:border-toss-blue"
        />
        <span className="text-sm text-toss-gray-600 w-8">{unit}</span>
      </span>
    </label>
  );
}

function Submit({ ok, children = "확인" }: { ok: boolean; children?: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={!ok}
      className={`mt-4 w-full py-3.5 rounded-xl text-base font-semibold transition-colors ${
        ok ? "bg-toss-blue text-white active:bg-blue-700" : "bg-white text-toss-gray-300"
      }`}
    >
      {children}
    </button>
  );
}
