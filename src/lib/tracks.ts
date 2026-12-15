import type { Program, ProgramNeed, Track } from "@/types/program";

/**
 * 이 앱이 맡는 세 대상(2026-12-15 결정). label은 짧은 이름, ask는 첫 화면의 고르기 문구, people은 그 사람들을 부르는 말이다.
 */
export const TRACKS: { id: Track; label: string; ask: string; people: string; hint: string; icon: string }[] = [
  { id: "student", label: "대학생", ask: "대학에 다녀요", people: "대학생들은", hint: "장학금, 학자금, 기숙사, 방학 인턴", icon: "🎓" },
  { id: "startup", label: "창업", ask: "창업을 준비하거나 하고 있어요", people: "창업하는 청년들은", hint: "사업화 자금, 융자와 보증, 공간, 교육", icon: "🚀" },
  { id: "challenge", label: "도전", ask: "취업, 자격증, 해외에 도전해요", people: "도전하는 청년들은", hint: "구직 수당, 응시료, 일경험, 해외 취업", icon: "🔥" },
];

export const TRACK_LABEL = Object.fromEntries(TRACKS.map((t) => [t.id, t.label])) as Record<Track, string>;
export const TRACK_PEOPLE = Object.fromEntries(TRACKS.map((t) => [t.id, t.people])) as Record<Track, string>;

/** 분류가 곧 갈래인 제도 */
const BY_NEED: Partial<Record<ProgramNeed, Track[]>> = {
  "장학금과 학자금": ["student"],
  "대학 생활": ["student"],
  "취업 지원": ["challenge"],
  "해외 진출": ["challenge"],
  "창업 자금": ["startup"],
  "창업 융자와 보증": ["startup"],
  "창업 공간": ["startup"],
  "창업 교육과 자문": ["startup"],
};

/**
 * 분류만으로 갈래가 정해지지 않는 제도. 공식 문구가 그 대상을 직접 가리키는 것만 넣는다.
 * 빈 배열은 분류는 맞지만 세 대상의 제도가 아니라는 뜻이다.
 */
const BY_ID: Record<string, Track[]> = {
  p05: ["challenge"], // 주거안정월세대출 (우대형 대상에 취업준비생)
  p14: ["student", "challenge"], // 청년 매입임대주택 (대학생, 취업준비생)
  p17: ["student"], // 기숙사형 청년주택 (대학생, 대학원생)
  p37: ["student"], // 청년안심주택 (대학생)
  p38: ["student", "challenge"], // SH 청년 매입임대주택 (대학생, 취업준비생)
  p41: ["challenge"], // 서울 청년수당 (미취업 청년)
  "g-B55370100009": ["student", "challenge", "startup"], // 햇살론유스 (대학생, 미취업 청년, 창업 1년 이내 청년사업자)
  "g-149200005006": ["challenge", "student"], // 청년 일경험 지원 (재학생도 참여)
  "g-B55252900212": ["student", "startup"], // 창업기숙사 (창업을 준비하는 대학생)
  "d-sc-winter": ["student"], // 서초구 겨울방학 행정인턴 (대학 재학생)
};

export function tracksOf(p: Pick<Program, "id" | "need">): Track[] {
  return BY_ID[p.id] ?? BY_NEED[p.need] ?? [];
}

/** 조사표의 묶음 이름이 내용과 어긋나는 제도는 카드에 보일 분류를 바꾼다. */
export const NEED_BY_ID: Record<string, ProgramNeed> = {
  p07: "자산 형성", // 청년 주택드림 청약통장
  p40: "자산 형성", // 희망두배 청년통장
  p41: "취업 지원", // 서울 청년수당
  p42: "자산 형성", // 서울 영테크 (재무상담)
  p43: "교통과 문화", // 기후동행패스
  p51: "마음과 건강", // 건강동행 서비스
  p53: "마음과 건강", // 청년 마음건강 지원
};
