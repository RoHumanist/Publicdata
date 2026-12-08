/**
 * 공공데이터 API 응답 → 앱 Subscription 타입 변환
 *
 * 구분 값과 날짜 형식은 2026-12-08 실제 응답 기준이다.
 * - APT: HOUSE_SECD 01(APT) + HOUSE_DTL_SECD 01(민영)/03(국민), HOUSE_SECD 10(신혼희망타운)
 * - 도시형/오피스텔: HOUSE_DTL_SECD_NM 오피스텔/도시형생활주택/민간임대
 * - 무순위(04), 불법행위 재공급(06), 임의공급(11), 공공지원민간임대(03)
 * - 공공지원민간임대와 임의공급은 날짜가 YYYYMMDD로 온다.
 */

import type {
  Conditions,
  Subscription,
  SubscriptionType,
  SpecialType,
  UnitInfo,
} from "@/types/subscription";
import type { ApiNoticeItem, ApiUnitItem, NoticeKind, RawNotice } from "./api-client";

/** "20261130" / "2026-11-30" → "2026-11-30", 없으면 undefined */
export function normDate(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const s = v.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  if (/^\d{8}$/.test(s)) return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
  return undefined;
}

/** "37,600" / "88350" / 88350 → 숫자(만원), 모르면 0 */
function toNumber(v: unknown): number {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  if (typeof v !== "string") return 0;
  const n = Number(v.replace(/,/g, "").trim());
  return Number.isFinite(n) ? n : 0;
}

/** 공고 종류 + 구분 코드 → 앱 유형 */
function mapType(kind: NoticeKind, item: ApiNoticeItem): SubscriptionType {
  if (kind === "remndr" || kind === "opt") return "무순위";
  if (kind === "pvtrent") return "민간임대";

  const dtl = item.HOUSE_DTL_SECD_NM ?? "";
  if (kind === "urbty") {
    return dtl.includes("민간임대") ? "민간임대" : "오피스텔";
  }

  // APT
  if (item.HOUSE_SECD === "10" || (item.HOUSE_SECD_NM ?? "").includes("신혼희망타운")) {
    return "신혼희망타운";
  }
  return item.HOUSE_DTL_SECD === "03" || dtl.includes("국민") ? "공공분양" : "민간분양";
}

/** 화면에 보여 줄 청약홈 원래 구분명 */
function categoryLabel(kind: NoticeKind, item: ApiNoticeItem): string {
  const secd = item.HOUSE_SECD_NM ?? "";
  const dtl = item.HOUSE_DTL_SECD_NM ?? "";
  if (kind === "apt") return [secd, dtl].filter(Boolean).join(" ");
  if (kind === "urbty") return dtl || secd;
  return secd;
}

/** 지역명: 청약홈 시·도 약칭 + 주소의 시·군·구 (예: "서울 서초구", "충남 천안시") */
function parseRegion(item: ApiNoticeItem): string {
  const sido = (item.SUBSCRPT_AREA_CODE_NM ?? "").trim();
  const tokens = (item.HSSPLY_ADRES ?? "").trim().split(/\s+/);
  const second = tokens[1] ?? "";
  if (sido && /[시군구]$/.test(second)) return `${sido} ${second}`;
  return sido || "기타";
}

/** 민영주택 예치금 하한 (전용 85㎡ 이하 기준, 만원) */
function minDepositFor(sido: string): number {
  if (sido === "서울" || sido === "부산") return 300;
  if (["인천", "대구", "광주", "대전", "울산"].includes(sido)) return 250;
  return 200;
}

/** 유형별 기본 조건. 공고문을 읽은 값이 아니라 유형으로 넣은 기본값이다. */
function buildConditions(item: ApiNoticeItem, subType: SubscriptionType): Conditions {
  if (subType === "민간분양") {
    return {
      needsAccount: true,
      minDeposit: minDepositFor((item.SUBSCRPT_AREA_CODE_NM ?? "").trim()),
      needsHomeless: false,
      needsHouseholder: false,
      notes: "예치금은 전용 85㎡ 이하 기준입니다. 면적이 크면 더 필요하니 공고문에서 확인하세요.",
    };
  }

  if (subType === "공공분양") {
    return {
      needsAccount: true,
      accountMonths: 24,
      accountPayments: 24,
      needsHomeless: true,
      needsHouseholder: false,
      incomeLimit: 100,
      assetLimit: 37900,
      notes: "소득과 자산 기준은 공급 유형마다 다릅니다. 공고문에서 확인하세요.",
    };
  }

  if (subType === "신혼희망타운") {
    return {
      needsAccount: true,
      needsHomeless: true,
      needsHouseholder: false,
      notes: "신혼부부, 예비신혼부부, 한부모가족 대상입니다. 소득과 자산 기준은 공고문에서 확인하세요.",
    };
  }

  if (subType === "무순위") {
    return {
      needsAccount: false,
      needsHomeless: false,
      needsHouseholder: false,
      notes: "무순위와 임의공급은 공고마다 신청 자격(무주택 여부, 거주 지역)이 다릅니다. 공고문에서 확인하세요.",
    };
  }

  if (subType === "민간임대") {
    return {
      needsAccount: false,
      needsHomeless: false,
      needsHouseholder: false,
      notes: "임대주택입니다. 신청 자격은 공고마다 다르니 공고문에서 확인하세요.",
    };
  }

  // 오피스텔, 도시형생활주택
  return {
    needsAccount: false,
    needsHomeless: false,
    needsHouseholder: false,
  };
}

/** 주택형 응답 → UnitInfo */
function transformUnit(kind: NoticeKind, u: ApiUnitItem): UnitInfo {
  // 도시형/오피스텔, 공공지원민간임대: EXCLUSE_AR, TP, SUPLY_AMOUNT
  if (kind === "urbty" || kind === "pvtrent") {
    const special =
      toNumber(u.SPSPLY_YGMN_HSHLDCO) +
      toNumber(u.SPSPLY_NEW_MRRG_HSHLDCO) +
      toNumber(u.SPSPLY_AGED_HSHLDCO);
    const total = toNumber(u.SUPLY_HSHLDCO);
    return {
      area: Math.round(toNumber(u.EXCLUSE_AR) * 100) / 100,
      price: toNumber(u.SUPLY_AMOUNT),
      count: total,
      typeName: (u.TP ?? "").toString().trim() || undefined,
      ...(kind === "pvtrent"
        ? { generalCount: toNumber(u.GNSPLY_HSHLDCO), specialCount: special }
        : {}),
    };
  }

  // APT, 무순위, 임의공급: HOUSE_TY "084.9903C" = 전용면적 + 타입
  const ty = (u.HOUSE_TY ?? "").toString().trim();
  const m = ty.match(/^(\d+(?:\.\d+)?)(.*)$/);
  const area = m ? Math.round(Number(m[1]) * 100) / 100 : 0;
  const suffix = m ? m[2].trim() : "";
  const general = toNumber(u.SUPLY_HSHLDCO);
  const special = toNumber(u.SPSPLY_HSHLDCO);

  return {
    area,
    price: toNumber(u.LTTOT_TOP_AMOUNT),
    count: general + special,
    typeName: area ? `${Math.floor(area)}${suffix}` : ty || undefined,
    generalCount: general,
    specialCount: special,
  };
}

/** 주택형의 특별공급 세대수로 특별공급 유형을 정한다. (추정하지 않는다) */
function specialTypesFrom(kind: NoticeKind, units: ApiUnitItem[]): SpecialType[] {
  const fields: [string, SpecialType][] =
    kind === "pvtrent"
      ? [
          ["SPSPLY_YGMN_HSHLDCO", "청년"],
          ["SPSPLY_NEW_MRRG_HSHLDCO", "신혼부부"],
        ]
      : [
          ["NWWDS_HSHLDCO", "신혼부부"],
          ["LFE_FRST_HSHLDCO", "생애최초"],
          ["MNYCH_HSHLDCO", "다자녀"],
          ["OLD_PARNTS_SUPORT_HSHLDCO", "노부모부양"],
          ["YGMN_HSHLDCO", "청년"],
          ["NWBB_HSHLDCO", "신생아"],
          ["INSTT_RECOMEND_HSHLDCO", "기관추천"],
        ];

  const types: SpecialType[] = ["일반"];
  for (const [field, label] of fields) {
    if (units.some((u) => toNumber(u[field]) > 0)) types.push(label);
  }
  return types;
}

/** 공고 한 건 → Subscription */
export function transformNotice({ kind, item, units: rawUnits }: RawNotice): Subscription {
  const subType = mapType(kind, item);

  const units = rawUnits
    .map((u) => transformUnit(kind, u))
    .sort((a, b) => a.area - b.area);

  const applyStart = normDate(item.RCEPT_BGNDE) ?? normDate(item.SUBSCRPT_RCEPT_BGNDE);
  const applyEnd = normDate(item.RCEPT_ENDDE) ?? normDate(item.SUBSCRPT_RCEPT_ENDDE);

  return {
    id: `${item.HOUSE_MANAGE_NO}-${item.PBLANC_NO}`,
    name: item.HOUSE_NM ?? "이름 없음",
    type: subType,
    category: categoryLabel(kind, item),
    region: parseRegion(item),
    address: item.HSSPLY_ADRES ?? "",
    totalUnits: item.TOT_SUPLY_HSHLDCO ?? 0,
    units,
    schedule: {
      announcementDate: normDate(item.RCRIT_PBLANC_DE),
      applyStartDate: applyStart,
      applyEndDate: applyEnd,
      specialStartDate: normDate(item.SPSPLY_RCEPT_BGNDE),
      firstPriorityDate: normDate(item.GNRL_RNK1_CRSPAREA_RCPTDE),
      secondPriorityDate: normDate(item.GNRL_RNK2_CRSPAREA_RCPTDE),
      resultDate: normDate(item.PRZWNER_PRESNATN_DE),
      contractStartDate: normDate(item.CNTRCT_CNCLS_BGNDE),
      contractEndDate: normDate(item.CNTRCT_CNCLS_ENDDE),
    },
    conditions: buildConditions(item, subType),
    specialTypes: specialTypesFrom(kind, rawUnits),
    sourceUrl: item.PBLANC_URL || undefined,
    homepageUrl: item.HMPG_ADRES || undefined,
    fetchedAt: new Date().toISOString(),
  };
}

/** 접수가 아직 끝나지 않은 공고만 남긴다. 접수일을 모르면 당첨 발표일로 본다. */
export function isOpen(sub: Subscription, today: string): boolean {
  const last =
    sub.schedule.applyEndDate ??
    sub.schedule.secondPriorityDate ??
    sub.schedule.firstPriorityDate ??
    sub.schedule.specialStartDate ??
    sub.schedule.resultDate;
  return !!last && last >= today;
}

/** 한국 시간 기준 오늘 (YYYY-MM-DD) */
export function todayKst(): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function transformAll(notices: RawNotice[]): Subscription[] {
  return notices.map(transformNotice);
}
