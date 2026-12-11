import type { Interest, Program, ProgramNeed } from "@/types/program";

export const INTERESTS: { id: Interest; label: string; hint: string; icon: string }[] = [
  { id: "job", label: "취업 준비", hint: "구직 수당, 응시료, 면접 정장", icon: "💼" },
  { id: "campus", label: "등록금·대학 생활", hint: "장학금, 학자금, 아침밥", icon: "🎓" },
  { id: "rent", label: "월세·보증금", hint: "월세 지원, 전세 대출, 세금 환급", icon: "💸" },
  { id: "house", label: "집 구하기", hint: "공공임대, 청약, 계약 안전", icon: "🏠" },
  { id: "money", label: "목돈 모으기", hint: "정부가 더해 주는 적금, 통장", icon: "💰" },
  { id: "life", label: "생활비·건강·문화", hint: "교통비, 마음건강, 문화패스", icon: "🚌" },
];

export const INTEREST_LABEL = Object.fromEntries(INTERESTS.map((i) => [i.id, i.label])) as Record<Interest, string>;

/** 공식 누리집을 직접 읽어 정리한 제도(programs.json)는 분류에서 관심사를 정한다. */
const BY_NEED: Partial<Record<ProgramNeed, Interest[]>> = {
  "월세와 현금": ["rent"],
  "대출과 보증": ["rent"],
  세금: ["rent"],
  "공공임대와 청약": ["house"],
  "계약 안전": ["house"],
  "생활과 안전": ["life"],
};

/** 분류와 관심사가 다른 제도 */
const BY_ID: Record<string, Interest[]> = {
  p07: ["money", "house"], // 청년 주택드림 청약통장
  p08: ["house"], // 청년 주택드림 디딤돌 대출 (구입자금)
  p14: ["house", "campus"], // 청년 매입임대 (대학생, 취업준비생은 나이를 보지 않음)
  p17: ["house", "campus"], // 기숙사형 청년주택
  p22: ["money", "house"], // 주택청약종합저축 소득공제
  p40: ["money"], // 희망두배 청년통장
  p41: ["job"], // 서울 청년수당
  p42: ["money"], // 서울 영테크 (재무상담)
};

export function interestsOf(p: Pick<Program, "id" | "need">): Interest[] {
  return BY_ID[p.id] ?? BY_NEED[p.need] ?? ["life"];
}

/** 조사표의 묶음 이름이 관심사와 어긋나는 제도는 카드에 보일 분류를 바꾼다. */
export const NEED_BY_ID: Record<string, ProgramNeed> = {
  p07: "자산 형성", // 청년 주택드림 청약통장
  p40: "자산 형성", // 희망두배 청년통장
  p41: "취업 지원", // 서울 청년수당
  p42: "자산 형성", // 서울 영테크 (재무상담)
  p43: "교통과 문화", // 기후동행패스
  p51: "마음과 건강", // 건강동행 서비스
  p53: "마음과 건강", // 청년 마음건강 지원
};
