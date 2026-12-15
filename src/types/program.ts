import type { Housing, Work } from "./subscription";

/* ── 지원 제도 (정부, 서울시, 자치구) ── */

export type ProgramLevel = "국가" | "서울시" | "자치구";

/**
 * 갈래. 이 앱이 맡는 세 대상이다(2026-12-15 결정): 대학생, 창업하는 청년, 도전하는 청년.
 * 첫 화면에서 고르고, 제도를 이 기준으로 묶어 보여 준다. 어느 갈래에도 들지 않는 제도는 "그 밖의 혜택"이다.
 */
export type Track = "student" | "startup" | "challenge";

export type ProgramNeed =
  | "월세와 현금"
  | "대출과 보증"
  | "공공임대와 청약"
  | "계약 안전"
  | "생활과 안전"
  | "세금"
  | "장학금과 학자금"
  | "대학 생활"
  | "취업 지원"
  | "자산 형성"
  | "교통과 문화"
  | "마음과 건강"
  | "창업 자금"
  | "창업 융자와 보증"
  | "창업 공간"
  | "창업 교육과 자문"
  | "해외 진출";

/** 상시: 연중 운영, 접수: 날짜가 정해진 접수, 마감: 올해 모집 종료, 기타: 확인 필요 */
export type ProgramStatus = "상시" | "접수" | "마감" | "기타";


/** 프로필로 판정하는 조건. 금액 단위는 만원. */
export interface ProgramRule {
  ageMin?: number;
  ageMax?: number;
  /** 나이 조건을 보지 않는 신분 (예: 대학생, 취업준비생) */
  ageWaivedFor?: Work[];
  single?: boolean; // 혼인 중이 아닐 것
  homeless?: boolean; // 무주택
  neverOwned?: boolean; // 주택을 소유한 적이 없을 것
  seoul?: boolean; // 서울 거주
  district?: string; // 특정 자치구 거주
  districtOrSchool?: boolean; // 그 구에 살지 않아도 그 구 안의 학교에 다니면 해당
  districtPreferred?: string; // 그 구 주민을 우대하거나 우선 선발하는 제도. 다른 곳에 살면 "확인 필요"로 둔다
  solo?: boolean; // 1인 가구
  housing?: Housing[]; // 지금 사는 형태
  depositMax?: number; // 지금 사는 집 보증금 상한
  rentMax?: number; // 지금 사는 집 월세 상한
  annualIncomeMax?: number; // 연소득 상한
  monthlyIncomeMax?: number; // 월소득 상한
  median?: number; // 기준 중위소득 대비 % 이하 (1인 가구만 판정)
  medianMin?: number; // 기준 중위소득 대비 % 초과
  assetMax?: number; // 총자산 상한
  work?: Work[]; // 해당하는 신분
  workMaybe?: Work[]; // 조건에 따라 해당할 수 있는 신분
  account?: boolean; // 청약통장 필요
  accountMonths?: number;
  accountPayments?: number;
}

export interface Program {
  id: string;
  name: string;
  level: ProgramLevel;
  need: ProgramNeed;
  agency: string;
  benefit: string;
  target: string;
  how: string;
  status: ProgramStatus;
  statusText: string;
  links: { label: string; url: string }[];
  checkedAt: string; // 공식 페이지를 확인한 날
  rule: ProgramRule;
  notes: string[]; // 신청 전에 확인할 것
  manual?: string; // 프로필로 판정할 수 없는 핵심 조건
  opens?: string; // 접수 시작 (YYYY-MM-DD)
  deadline?: string; // 접수 마감 (YYYY-MM-DD)
  tracks: Track[];
  /** 정부24 API에서 가져온 제도. 값이 없으면 공식 누리집을 직접 읽어 정리한 제도다. */
  source?: "정부24";
  sourceUpdated?: string; // 정부24 레코드가 마지막으로 수정된 날
  /**
   * 정부24에서 가져온 제도를 운영 기관의 공식 누리집과 대조한 날.
   * 값이 있으면 직접 조사한 제도와 같이 판정하고, 없으면 "확인 필요"까지만 판정한다.
   */
  officialAt?: string;
  /** 이 제도가 대신하는 옛 제도의 id. 구청 누리집에서 다시 확인한 내용이 서울시 포털에서 옮긴 내용을 대신할 때 쓴다. */
  replaces?: string;
}
