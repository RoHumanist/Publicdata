import type { QuestionId, UserProfile } from "@/types/subscription";
import type { Program, ProgramStatus } from "@/types/program";

/**
 * 2026년 1인 가구 기준 중위소득 100% (만원).
 * 서울시 공고문에 적힌 60%(1,538,543원), 120%(3,077,086원), 150%(3,846,357원)에서 역산한 값과 같다.
 */
const MEDIAN_SOLO_2026 = 256.4238;

/**
 * 가능: 답한 조건으로는 걸리는 것이 없음. 확인: 프로필로 판정할 수 없는 조건이 있음.
 * 미정: 아직 답하지 않은 조건이 있어 판정하지 못함. 불가: 조건에 맞지 않음.
 */
export type Verdict = "가능" | "확인" | "미정" | "불가";

/** 화면에 보여 줄 접수 상태 (오늘 날짜를 반영) */
export type LiveStatus = "접수 중" | "접수 예정" | "접수 끝남" | "상시" | "올해 마감" | "확인 필요";

export interface ProgramMatch {
  program: Program;
  verdict: Verdict;
  reasons: string[]; // 맞지 않는 조건
  checks: string[]; // 프로필로 판정하지 못한 조건
  asks: QuestionId[]; // 답하면 판정할 수 있는 질문
  live: LiveStatus;
}

export function todayKst(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function liveStatus(p: Program, today: string): LiveStatus {
  const base: Record<ProgramStatus, LiveStatus> = {
    상시: "상시",
    접수: "접수 중",
    마감: "올해 마감",
    기타: "확인 필요",
  };
  if (p.status !== "접수") return base[p.status];
  if (p.deadline && today > p.deadline) return "접수 끝남";
  if (p.opens && today < p.opens) return "접수 예정";
  return "접수 중";
}

const man = (n: number) =>
  n >= 10000 ? `${Math.round((n / 10000) * 100) / 100}억원` : `${n.toLocaleString("ko-KR")}만원`;

export function matchProgram(p: Program, profile: UserProfile, today: string): ProgramMatch {
  const r = p.rule;
  const reasons: string[] = [];
  const checks: string[] = [];
  const asks: QuestionId[] = [];
  const known = (q: QuestionId) => profile.answered.includes(q);
  const ask = (q: QuestionId) => {
    if (!asks.includes(q)) asks.push(q);
  };

  // 나이
  if (r.ageMin !== undefined || r.ageMax !== undefined) {
    if (!known("age")) ask("age");
    else {
      const under = r.ageMin !== undefined && profile.age < r.ageMin;
      const over = r.ageMax !== undefined && profile.age > r.ageMax;
      if (under || over) {
        if (r.ageWaivedFor && !known("work")) ask("work");
        else if (r.ageWaivedFor?.includes(profile.work)) {
          checks.push("나이 기준 밖이어서 대학생이나 취업준비생 자격으로만 해당합니다");
        } else {
          if (under) reasons.push(`만 ${r.ageMin}세 이상 대상`);
          if (over) reasons.push(`만 ${r.ageMax}세 이하 대상`);
        }
      }
    }
  }

  // 혼인, 주택
  if (r.single || r.homeless || r.neverOwned) {
    if (!known("own")) ask("own");
    else {
      if (r.single && profile.isMarried) reasons.push("혼인 중이 아닌 사람 대상");
      if (r.homeless && !profile.isHomeless) reasons.push("무주택자 대상");
      if (r.neverOwned && !(profile.isHomeless && profile.isFirstTimeBuyer)) {
        reasons.push("주택을 소유한 적이 없는 사람 대상");
      }
    }
  }

  // 사는 곳
  if (r.seoul || r.district || r.districtPreferred) {
    if (!known("where")) ask("where");
    else {
      if (r.seoul && !profile.livesInSeoul) reasons.push("서울 거주자 대상");
      // 구민을 우대하거나 우선 선발하는 제도는 다른 곳에 살아도 "불가"로 두지 않는다
      if (r.districtPreferred && !(profile.livesInSeoul && profile.district === r.districtPreferred)) {
        checks.push(`${r.districtPreferred} 주민을 우선합니다. 다른 곳에 살면 참여할 수 있는지 확인이 필요합니다`);
      }
      if (r.district) {
        const lives = profile.livesInSeoul && profile.district === r.district;
        if (profile.livesInSeoul && !profile.district) {
          checks.push(`${r.district} 거주자 대상입니다. 내 조건에 사는 구를 넣으면 판정합니다`);
        } else if (!lives && r.districtOrSchool) {
          // 그 구에 살지 않아도 그 구 안의 학교에 다니면 해당하는 제도
          if (!known("work")) ask("work");
          else if (profile.work === "학생") {
            checks.push(`${r.district}에 살지 않으면 ${r.district} 안의 고등학교나 대학교에 다니는 경우에만 해당합니다`);
          } else reasons.push(`${r.district} 거주자 또는 ${r.district} 안의 학교 재학생 대상`);
        } else if (!lives) reasons.push(`${r.district} 거주자 대상`);
      }
    }
  }

  // 사는 형태
  if (r.solo || r.housing || r.depositMax !== undefined || r.rentMax !== undefined) {
    if (!known("home")) ask("home");
    else {
      if (r.solo && !profile.isSolo) reasons.push("1인 가구 대상");
      if (r.housing && !r.housing.includes(profile.housing)) {
        reasons.push(`${r.housing.join(", ")} 거주자 대상`);
      }
      const renting = profile.housing === "월세" || profile.housing === "전세";
      if (r.depositMax !== undefined && renting && profile.rentDeposit > r.depositMax) {
        reasons.push(`보증금 ${man(r.depositMax)} 이하 대상`);
      }
      if (r.rentMax !== undefined && profile.housing === "월세" && profile.monthlyRent > r.rentMax) {
        reasons.push(`월세 ${man(r.rentMax)} 이하 대상`);
      }
    }
  }

  // 소득, 자산
  const usesMedian = r.median !== undefined || r.medianMin !== undefined;
  if (r.annualIncomeMax !== undefined || r.monthlyIncomeMax !== undefined || r.assetMax !== undefined || usesMedian) {
    if (!known("income")) ask("income");
    else {
      const annual = profile.monthlyIncome * 12;
      if (r.annualIncomeMax !== undefined && annual > r.annualIncomeMax) {
        reasons.push(`연소득 ${man(r.annualIncomeMax)} 이하 대상`);
      }
      if (r.monthlyIncomeMax !== undefined && profile.monthlyIncome > r.monthlyIncomeMax) {
        reasons.push(`월소득 ${man(r.monthlyIncomeMax)} 이하 대상`);
      }
      if (r.assetMax !== undefined && profile.totalAssets > r.assetMax) {
        reasons.push(`총자산 ${man(r.assetMax)} 이하 대상`);
      }
      if (usesMedian) {
        // 기준 중위소득은 가구원 수에 따라 달라서 혼자 사는지를 알아야 한다.
        if (!known("home")) ask("home");
        else if (!profile.isSolo) {
          checks.push("소득 기준이 가구원 수에 따라 달라서 1인 가구가 아니면 판정하지 못합니다");
        } else {
          if (r.median !== undefined) {
            const limit = Math.floor((MEDIAN_SOLO_2026 * r.median) / 100);
            if (profile.monthlyIncome > limit) {
              reasons.push(`기준 중위소득 ${r.median}% 이하 대상 (1인 가구 월 ${limit}만원)`);
            }
          }
          if (r.medianMin !== undefined) {
            const floor = Math.floor((MEDIAN_SOLO_2026 * r.medianMin) / 100);
            if (profile.monthlyIncome <= floor) {
              reasons.push(`기준 중위소득 ${r.medianMin}% 초과 대상 (1인 가구 월 ${floor}만원)`);
            }
          }
        }
      }
    }
  }

  // 일
  if (r.work) {
    if (!known("work")) ask("work");
    else if (!r.work.includes(profile.work)) {
      if (r.workMaybe?.includes(profile.work)) {
        checks.push(
          profile.work === "학생"
            ? "학생은 미취업자로 보는지, 졸업을 앞두었는지에 따라 해당 여부가 달라집니다"
            : "일하는 시간과 기간에 따라 해당 여부가 달라집니다"
        );
      } else {
        const label = { 근로: "일하는 사람", 미취업: "미취업자", 학생: "학생" } as const;
        reasons.push(`${r.work.map((w) => label[w]).join(", ")} 대상`);
      }
    }
  }

  // 청약통장
  if (r.account) {
    if (!known("account")) ask("account");
    else {
      if (!profile.hasAccount) reasons.push("청약통장 필요");
      if (r.accountMonths && profile.hasAccount && profile.accountMonths < r.accountMonths) {
        reasons.push(`통장 가입 ${r.accountMonths}개월 이상 필요`);
      }
      if (r.accountPayments && profile.hasAccount && profile.accountPayments < r.accountPayments) {
        reasons.push(`통장 납입 ${r.accountPayments}회 이상 필요`);
      }
    }
  }

  if (p.manual) checks.unshift(p.manual);
  // 정부24 레코드는 공식 누리집보다 늦게 바뀔 수 있어, 공식 누리집과 대조하지 못한 제도는 "해당 가능"으로 올리지 않는다.
  if (p.source === "정부24" && !p.officialAt) {
    checks.push("정부24에 등록된 내용으로 고른 제도예요. 세부 자격은 공식 페이지에서 확인해야 해요");
  }

  const verdict: Verdict =
    reasons.length > 0 ? "불가" : asks.length > 0 ? "미정" : checks.length > 0 ? "확인" : "가능";
  return { program: p, verdict, reasons, checks, asks, live: liveStatus(p, today) };
}

const VERDICT_ORDER: Record<Verdict, number> = { 가능: 0, 확인: 1, 미정: 2, 불가: 3 };
export const LIVE_ORDER: Record<LiveStatus, number> = {
  "접수 중": 0,
  "접수 예정": 1,
  상시: 2,
  "확인 필요": 3,
  "올해 마감": 4,
  "접수 끝남": 5,
};

export function matchPrograms(programs: Program[], profile: UserProfile): ProgramMatch[] {
  const today = todayKst();
  return programs
    .map((p) => matchProgram(p, profile, today))
    .sort(
      (a, b) =>
        VERDICT_ORDER[a.verdict] - VERDICT_ORDER[b.verdict] ||
        LIVE_ORDER[a.live] - LIVE_ORDER[b.live] ||
        (a.program.deadline ?? "9999").localeCompare(b.program.deadline ?? "9999")
    );
}
