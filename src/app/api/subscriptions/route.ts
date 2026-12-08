import { NextResponse } from "next/server";
import { fetchAllNotices } from "@/lib/api-client";
import { isOpen, todayKst, transformAll } from "@/lib/transform";
import { MOCK_SUBSCRIPTIONS } from "@/lib/mock-data";

/**
 * GET /api/subscriptions
 *
 * 응답: { source: "live" | "sample", fetchedAt, failed, items }
 * - API 키가 있으면 청약홈 실제 데이터 (접수가 끝나지 않은 공고만)
 * - API 키가 없으면 개발 환경에서만 예시 데이터. 운영에서는 503을 돌려준다.
 *   (예시 데이터가 실제 공고처럼 보이는 일을 막는다)
 */
export async function GET() {
  const hasKey = !!process.env.PUBLIC_DATA_API_KEY;
  const fetchedAt = new Date().toISOString();

  if (!hasKey) {
    if (process.env.NODE_ENV === "development") {
      return NextResponse.json({
        source: "sample",
        fetchedAt,
        failed: [],
        items: MOCK_SUBSCRIPTIONS,
      });
    }
    return NextResponse.json(
      { error: "청약 데이터 연결이 설정되지 않았습니다" },
      { status: 503 }
    );
  }

  try {
    const { notices, failed } = await fetchAllNotices();
    const today = todayKst();
    const items = transformAll(notices).filter((s) => isOpen(s, today));

    return NextResponse.json({ source: "live", fetchedAt, failed, items });
  } catch (e) {
    console.error("청약홈 조회 실패:", e);
    return NextResponse.json(
      { error: "청약홈 데이터를 가져오지 못했습니다" },
      { status: 502 }
    );
  }
}
