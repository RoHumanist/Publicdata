/**
 * 공공데이터포털 - 한국부동산원 청약홈 분양정보 조회 서비스
 * https://www.data.go.kr/data/15098547/openapi.do
 *
 * 공고 5종 + 주택형 5종을 전국 기준 최신순으로 한 번씩 조회한다. (총 10회 호출)
 * 2026-12-08 실측: 최신순 정렬, perPage 1000까지 응답 확인.
 */

const BASE_URL = "https://api.odcloud.kr/api/ApplyhomeInfoDetailSvc/v1";

/** 공고 종류 */
export type NoticeKind = "apt" | "urbty" | "remndr" | "pvtrent" | "opt";

const SOURCES: Record<NoticeKind, { detail: string; mdl: string }> = {
  apt: { detail: "getAPTLttotPblancDetail", mdl: "getAPTLttotPblancMdl" },
  urbty: { detail: "getUrbtyOfctlLttotPblancDetail", mdl: "getUrbtyOfctlLttotPblancMdl" },
  remndr: { detail: "getRemndrLttotPblancDetail", mdl: "getRemndrLttotPblancMdl" },
  pvtrent: { detail: "getPblPvtRentLttotPblancDetail", mdl: "getPblPvtRentLttotPblancMdl" },
  opt: { detail: "getOPTLttotPblancDetail", mdl: "getOPTLttotPblancMdl" },
};

const DETAIL_PER_PAGE = 300;
const MDL_PER_PAGE = 1000;

/* ── 공공데이터 API 응답 타입 ── */

/** 공고 한 건. 종류마다 필드가 달라서 공통 필드만 고정한다. */
export interface ApiNoticeItem {
  HOUSE_MANAGE_NO: string;
  PBLANC_NO: string;
  HOUSE_NM: string;
  HOUSE_SECD: string;
  HOUSE_SECD_NM: string;
  HOUSE_DTL_SECD?: string;
  HOUSE_DTL_SECD_NM?: string;
  RENT_SECD_NM?: string;
  SUBSCRPT_AREA_CODE: string;
  SUBSCRPT_AREA_CODE_NM: string;
  HSSPLY_ADRES: string;
  TOT_SUPLY_HSHLDCO: number;
  RCRIT_PBLANC_DE: string;
  // APT
  RCEPT_BGNDE?: string | null;
  RCEPT_ENDDE?: string | null;
  SPSPLY_RCEPT_BGNDE?: string | null;
  SPSPLY_RCEPT_ENDDE?: string | null;
  GNRL_RNK1_CRSPAREA_RCPTDE?: string | null;
  GNRL_RNK2_CRSPAREA_RCPTDE?: string | null;
  // APT 외
  SUBSCRPT_RCEPT_BGNDE?: string | null;
  SUBSCRPT_RCEPT_ENDDE?: string | null;
  PRZWNER_PRESNATN_DE?: string | null;
  CNTRCT_CNCLS_BGNDE?: string | null;
  CNTRCT_CNCLS_ENDDE?: string | null;
  HMPG_ADRES?: string | null;
  PBLANC_URL?: string | null;
  [key: string]: unknown;
}

/** 주택형 한 건. 종류마다 면적, 금액 필드 이름이 다르다. */
export interface ApiUnitItem {
  HOUSE_MANAGE_NO: string;
  PBLANC_NO: string;
  MODEL_NO?: string;
  HOUSE_TY?: string; // "084.9903C" (전용면적 + 타입)
  EXCLUSE_AR?: string; // 전용면적
  TP?: string; // 타입명
  LTTOT_TOP_AMOUNT?: string | number; // 공급금액 최고가 (만원)
  SUPLY_AMOUNT?: string | number; // 공급금액 (만원)
  SUPLY_HSHLDCO?: number;
  SPSPLY_HSHLDCO?: number;
  [key: string]: unknown;
}

export interface RawNotice {
  kind: NoticeKind;
  item: ApiNoticeItem;
  units: ApiUnitItem[];
}

interface ApiResponse<T> {
  currentCount: number;
  data: T[];
  matchCount: number;
  page: number;
  perPage: number;
  totalCount: number;
}

/* ── API 호출 ── */

async function fetchPage<T>(endpoint: string, perPage: number): Promise<T[]> {
  const apiKey = process.env.PUBLIC_DATA_API_KEY ?? "";
  if (!apiKey) throw new Error("PUBLIC_DATA_API_KEY 없음");

  const url = new URL(`${BASE_URL}/${endpoint}`);
  url.searchParams.set("serviceKey", apiKey);
  url.searchParams.set("page", "1");
  url.searchParams.set("perPage", String(perPage));

  const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
  if (!res.ok) throw new Error(`${endpoint} 응답 ${res.status}`);

  const body: ApiResponse<T> = await res.json();
  return body.data ?? [];
}

/* ── 공개 API ── */

/**
 * 공고 5종과 주택형을 받아 공고별로 묶는다.
 * 일부 종류가 실패하면 failed에 이름을 담고 나머지는 돌려준다.
 * 공고 조회가 전부 실패하면 예외를 던진다.
 */
export async function fetchAllNotices(): Promise<{ notices: RawNotice[]; failed: string[] }> {
  const kinds = Object.keys(SOURCES) as NoticeKind[];
  const failed: string[] = [];

  const perKind = await Promise.all(
    kinds.map(async (kind) => {
      const [detail, mdl] = await Promise.allSettled([
        fetchPage<ApiNoticeItem>(SOURCES[kind].detail, DETAIL_PER_PAGE),
        fetchPage<ApiUnitItem>(SOURCES[kind].mdl, MDL_PER_PAGE),
      ]);

      if (detail.status === "rejected") {
        console.error(`공고 조회 실패(${kind}):`, detail.reason);
        failed.push(SOURCES[kind].detail);
        return [] as RawNotice[];
      }
      if (mdl.status === "rejected") {
        console.error(`주택형 조회 실패(${kind}):`, mdl.reason);
        failed.push(SOURCES[kind].mdl);
      }

      const unitsByNotice = new Map<string, ApiUnitItem[]>();
      if (mdl.status === "fulfilled") {
        for (const u of mdl.value) {
          const key = `${u.HOUSE_MANAGE_NO}-${u.PBLANC_NO}`;
          const list = unitsByNotice.get(key);
          if (list) list.push(u);
          else unitsByNotice.set(key, [u]);
        }
      }

      return detail.value.map((item) => ({
        kind,
        item,
        units: unitsByNotice.get(`${item.HOUSE_MANAGE_NO}-${item.PBLANC_NO}`) ?? [],
      }));
    })
  );

  const detailFailures = failed.filter((f) => f.endsWith("Detail")).length;
  if (detailFailures === kinds.length) {
    throw new Error("청약홈 공고 조회가 모두 실패했습니다");
  }

  // 중복 제거 (주택관리번호 + 공고번호)
  const seen = new Set<string>();
  const notices = perKind.flat().filter(({ item }) => {
    const key = `${item.HOUSE_MANAGE_NO}-${item.PBLANC_NO}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return { notices, failed };
}
