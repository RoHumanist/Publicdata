import type { Interest } from "./program";

/* ── 청약 유형 ── */
export type SubscriptionType =
  | "민간분양"
  | "공공분양"
  | "신혼희망타운"
  | "청년특별공급"
  | "행복주택"
  | "국민임대"
  | "장기전세"
  | "오피스텔"
  | "민간임대"
  | "무순위";

export type SpecialType =
  | "일반"
  | "청년"
  | "신혼부부"
  | "생애최초"
  | "다자녀"
  | "노부모부양"
  | "국가유공자"
  | "신생아"
  | "기관추천";

/* ── 청약 정보 ── */
export interface Subscription {
  id: string;
  name: string;
  type: SubscriptionType;
  category?: string; // 청약홈 원래 구분명 (예: "APT 민영", "임의공급")
  region: string; // "서울 강남구"
  address: string;
  totalUnits: number;
  units: UnitInfo[];
  schedule: Schedule;
  conditions: Conditions;
  specialTypes: SpecialType[];
  sourceUrl?: string; // 청약홈 공고 페이지
  homepageUrl?: string; // 분양 홈페이지
  fetchedAt: string;
}

export interface UnitInfo {
  area: number; // 전용면적 ㎡ (모르면 0)
  price: number; // 공급금액 최고가 만원 (모르면 0)
  count: number; // 공급 세대수 합계
  typeName?: string; // 주택형 (예: "84A")
  generalCount?: number; // 일반공급
  specialCount?: number; // 특별공급
}

export interface Schedule {
  announcementDate?: string;
  applyStartDate?: string; // 접수 시작 (전체)
  applyEndDate?: string; // 접수 마감 (전체)
  specialStartDate?: string;
  firstPriorityDate?: string;
  secondPriorityDate?: string;
  resultDate?: string;
  contractStartDate?: string;
  contractEndDate?: string;
}

export interface Conditions {
  needsAccount: boolean; // 청약통장 필요 여부
  accountMonths?: number; // 가입기간 (개월)
  accountPayments?: number; // 납입횟수
  minDeposit?: number; // 예치금 (만원)
  needsHomeless: boolean;
  needsHouseholder: boolean;
  incomeLimit?: number; // 도시근로자 월평균소득 대비 % (예: 100 = 100%)
  assetLimit?: number; // 자산기준 (만원)
  ageRange?: { min: number; max: number };
  needsSingle?: boolean; // 미혼 필수
  needsMarried?: boolean; // 기혼 필수
  marriageYears?: number; // 혼인 N년 이내
  notes?: string;
}

/* ── 유저 프로필 (내 조건) ── */
export type Housing = "월세" | "전세" | "자가" | "가족과 거주";
export type Work = "근로" | "미취업" | "학생";

/** 조건을 묻는 질문. 답한 질문만 판정에 쓰고, 답하지 않은 조건은 추측하지 않는다. */
export type QuestionId = "age" | "where" | "work" | "home" | "income" | "own" | "account";
export const ALL_QUESTIONS: QuestionId[] = ["age", "where", "work", "home", "income", "own", "account"];

export interface UserProfile {
  // 기본
  age: number;
  isMarried: boolean;
  marriageYears: number;
  numChildren: number;

  // 주택
  isHomeless: boolean;
  isHouseholder: boolean;
  isFirstTimeBuyer: boolean; // 생애최초

  // 청약통장
  hasAccount: boolean;
  accountMonths: number;
  accountPayments: number;
  deposit: number; // 만원

  // 소득/자산
  monthlyIncome: number; // 만원
  totalAssets: number; // 만원

  // 사는 곳과 일 (지원 제도 판정에 쓴다)
  livesInSeoul: boolean;
  district: string; // 서울 자치구. 모르면 ""
  isSolo: boolean; // 1인 가구
  housing: Housing;
  rentDeposit: number; // 지금 사는 집 보증금 (만원)
  monthlyRent: number; // 지금 사는 집 월세 (만원)
  work: Work;

  // 관심
  regions: string[];
  types: SubscriptionType[];
  interests: Interest[]; // 첫 화면에서 고른 관심사
  answered: QuestionId[]; // 답한 질문
}

export const DEFAULT_PROFILE: UserProfile = {
  age: 30,
  isMarried: false,
  marriageYears: 0,
  numChildren: 0,
  isHomeless: true,
  isHouseholder: false,
  isFirstTimeBuyer: true,
  hasAccount: true,
  accountMonths: 24,
  accountPayments: 24,
  deposit: 600,
  monthlyIncome: 350,
  totalAssets: 20000,
  livesInSeoul: true,
  district: "",
  isSolo: true,
  housing: "월세",
  rentDeposit: 1000,
  monthlyRent: 50,
  work: "근로",
  regions: [],
  types: [],
  interests: [],
  answered: [],
};
