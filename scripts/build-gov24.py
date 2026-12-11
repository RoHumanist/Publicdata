"""정부24 공공서비스(혜택) 정보 API에서 고른 청년 제도를 받아 src/data/programs-gov24.json을 만든다.

사용: python -X utf8 scripts/build-gov24.py [--dump <serviceList 전체 응답 JSON>]

- 인증키는 .env.local의 PUBLIC_DATA_API_KEY에서 읽는다. 키는 출력하지 않는다.
- --dump를 주면 API를 부르지 않고 미리 받아 둔 전체 응답에서 찾는다.
- 아래 표(P)에는 화면에 보일 한 줄 요약(benefit)과 판정 규칙을 사람이 적는다.
  요약에 쓴 숫자가 API 원문에 없으면 멈춘다. 원문 금액이 바뀌면 여기서 걸린다.
- 정부24 레코드는 공식 누리집보다 늦게 바뀔 수 있다. 그래서 앱은 이 제도들을
  "해당 가능"으로 올리지 않고 "확인 필요"까지만 판정한다(src/lib/match-programs.ts).
- 규칙에는 원문에 적힌 조건만 옮긴다. 금액 단위는 만원이다.
"""
import datetime
import json
import os
import re
import sys
import urllib.parse
import urllib.request

API = "https://api.odcloud.kr/api/gov24/v3/serviceList"
OUT = "src/data/programs-gov24.json"

# 서비스ID -> 설정
# level: 국가 | 서울시 | 자치구, need: 카드에 보일 분류, interests: 관심사 키
P = {
    # ── 등록금과 대학 생활 ──
    "SD0000004508": dict(
        name="국가장학금 I유형", level="국가", need="장학금과 학자금", interests=["campus"],
        benefit="등록금 범위 안에서 학자금 지원구간별로 지원. 1~3구간 연 600만원, 4~6구간 연 440만원, 7~8구간 연 360만원, 9구간 연 100만원. 기초생활수급자와 차상위계층은 등록금 전액",
        rule={"work": ["학생"]},
        manual="학자금 지원구간 9구간 이하이고 직전 학기에 12학점 이상을 80점 이상으로 이수해야 합니다. 구간은 한국장학재단이 산정합니다.",
        notes=["신입생과 편입생은 첫 학기에 성적과 이수학점 기준을 보지 않습니다."],
    ),
    "GES000000120": dict(
        name="국가근로장학금", level="국가", need="장학금과 학자금", interests=["campus"],
        benefit="교내 근로 시간당 10,320원, 교외 근로 시간당 12,790원('26년도 기준). 월 80시간, 학기당 640시간 범위 안에서 인정",
        rule={"work": ["학생"]},
        manual="사업 참여 대학의 재학생 가운데 성적(70점 이상)과 학자금 지원 9구간 이하를 충족한 학생을 대학이 선발합니다.",
    ),
    "GES000000110": dict(
        name="취업 후 상환 학자금대출", level="국가", need="장학금과 학자금", interests=["campus"],
        benefit="등록금 대출은 등록금 전액, 생활비 대출은 연 400만원(학기당 200만원). 금리 1.7%(2026년 2학기, 변동금리). 소득이 생긴 뒤에 소득 수준에 따라 상환",
        rule={"work": ["학생"], "ageMax": 40},
        notes=["학부생은 만 35세 이하, 대학원생은 만 40세 이하가 대상입니다.", "생활비 대출은 학부생 8구간 이하 등 소득 기준이 있습니다."],
    ),
    "154300005045": dict(
        name="천원의 아침밥", level="국가", need="대학 생활", interests=["campus", "life"],
        benefit="참여 대학에서 아침 식사를 1,000원에 제공. 참여 대학은 전국 220개",
        rule={"work": ["학생"]},
        manual="다니는 대학이 참여 대학이어야 합니다(사이버, 원격 대학 제외).",
    ),
    "B55252900213": dict(
        name="대학생 연합생활관 (기숙사)", level="국가", need="대학 생활", interests=["campus", "house"],
        benefit="경기도 고양시 원흥역 근처 기숙사. 월 150,000원(학기별 900,000원), 보증금 150,000원",
        rule={"work": ["학생"]},
        manual="학기마다 모집합니다(1학기 1월, 2학기 7월). 원격대학과 사이버대학은 제외됩니다.",
    ),
    "O00086200001": dict(
        name="서초다산장학재단 장학금", level="자치구", need="장학금과 학자금", interests=["campus"],
        benefit="저소득, 다자녀 가구 대학생 300만원, 고등학생 100만원",
        rule={"district": "서초구", "work": ["학생"]},
        manual="서초구에 주민등록을 두고 1년 이상 거주한 저소득, 다자녀 가구의 학생이 대상이고 선발 공고가 날 때 신청합니다.",
    ),
    "O00087000001": dict(
        name="송파구인재육성장학재단 장학금", level="자치구", need="장학금과 학자금", interests=["campus"],
        benefit="기준 중위소득 100% 내외 가정의 대학생 200만원, 고등학생 100만원",
        rule={"district": "송파구", "work": ["학생"]},
        manual="공고일 기준 송파구에 연속 3년 이상 거주해야 하고, 대학생은 기준 중위소득 100% 내외 가정이 대상입니다.",
    ),
    # ── 취업 준비 ──
    "149200005007": dict(
        name="국민취업지원제도", level="국가", need="취업 지원", interests=["job"],
        benefit="상담, 직업훈련, 일경험 연계 같은 취업지원 서비스 제공. I유형은 구직촉진수당 월 60~100만원을 6개월 지원",
        rule={"ageMin": 15, "ageMax": 69, "work": ["미취업"], "workMaybe": ["근로", "학생"]},
        manual="유형마다 소득, 재산, 취업경험 기준이 다릅니다(I유형 요건심사형은 중위소득 60% 이하, 청년은 II유형에서 소득을 보지 않음).",
    ),
    "149200005006": dict(
        name="청년 일경험 지원", level="국가", need="취업 지원", interests=["job"],
        benefit="기업에서 과업을 해 보는 인턴형(1~5개월 내외), 기업이 낸 프로젝트를 하는 프로젝트형(2개월 내외) 등 일경험 프로그램",
        rule={"ageMin": 15, "ageMax": 34, "work": ["미취업"], "workMaybe": ["학생"]},
        manual="사업 공고에 따라 모집합니다.",
    ),
    "149200005033": dict(
        name="청년도전지원사업", level="국가", need="취업 지원", interests=["job"],
        benefit="밀착상담, 자신감 회복, 진로탐색, 취업역량 강화 프로그램과 참여수당, 인센티브 제공. 이수하면 국민취업지원제도, 일경험, 직업훈련으로 연계",
        rule={"ageMin": 18, "ageMax": 34, "work": ["미취업"]},
        manual="신청 전 6개월간 취업, 교육, 직업훈련 참여 이력이 없고 구직단념청년 문답표 21점 이상이어야 합니다.",
    ),
    "149200005023": dict(
        name="청년 국가기술자격시험 응시료 지원", level="국가", need="취업 지원", interests=["job"],
        benefit="한국산업인력공단이 시행하는 국가기술자격 시험 응시료의 50%를 먼저 감면('26년 기준 491 종목). 1인당 총 3회, 지원금 소진 시까지",
        rule={"ageMax": 34},
    ),
    "149200000026": dict(
        name="국민내일배움카드", level="국가", need="취업 지원", interests=["job"],
        benefit="5년간 300~500만원 한도 안에서 고용노동부가 인정한 훈련과정의 훈련비 일부 또는 전액 지원",
        rule={},
        manual="훈련 상담에서 필요성이 인정되어야 합니다. 졸업까지 2년 넘게 남은 대학생, 공무원 등은 제외됩니다.",
    ),
    "611000000144": dict(
        name="취업날개 서비스 (면접 정장 대여)", level="서울시", need="취업 지원", interests=["job"],
        benefit="면접 정장 무료 대여. 1회에 3박 4일, 1인당 연 10회까지",
        rule={"seoul": True, "ageMax": 39},
        notes=["고교 졸업예정자부터 39세 이하까지가 대상입니다."],
    ),
    "313000000127": dict(
        name="마포구 청년 취업준비 비용 지원", level="자치구", need="취업 지원", interests=["job"],
        benefit="자격시험 응시료와 면접 헤어·메이크업 비용을 1인당 최대 10만원까지 실비 지원(어학 19종, 한국사능력검정시험, 국가공인자격증 888종)",
        rule={"district": "마포구", "ageMin": 19, "ageMax": 39, "work": ["미취업"], "workMaybe": ["근로"]},
        notes=["올해 1월 1일 이후에 치른 자격시험과 면접이 대상이고 통합 1회만 신청할 수 있습니다.", "3개월 이하 또는 주 30시간 이하 단기근로자는 증빙을 내면 지원할 수 있습니다."],
    ),
    "313000000155": dict(
        name="마포구 청년 면접정장 대여", level="자치구", need="취업 지원", interests=["job"],
        benefit="면접 정장 무상 대여(2박3일)",
        rule={"district": "마포구", "work": ["미취업"], "workMaybe": ["근로", "학생"]},
    ),
    # ── 목돈 모으기 ──
    "B55370100044": dict(
        name="청년미래적금", level="국가", need="자산 형성", interests=["money"],
        benefit="3년 동안 월 최대 50만원까지 넣는 적금. 정부기여금으로 월 납입금액의 6%(일반형) 또는 12%(우대형)를 더해 주고 이자소득은 비과세",
        rule={"ageMin": 19, "ageMax": 34, "annualIncomeMax": 7500},
        manual="가구소득이 기준 중위소득 200% 이하여야 하고, 정부기여금은 총급여 6,000만원 이하 등 소득 구간에 따라 달라집니다.",
    ),
    "135200005013": dict(
        name="청년내일저축계좌", level="국가", need="자산 형성", interests=["money"],
        benefit="본인 적립금(월 10~50만원)에 정부지원금(30만원)을 매칭",
        rule={"ageMin": 15, "ageMax": 39, "work": ["근로"], "median": 50},
        notes=["월 10만원 이상 근로, 사업 소득이 있어야 합니다."],
    ),
    "B55370100009": dict(
        name="햇살론유스", level="국가", need="대출과 보증", interests=["money"],
        benefit="1인당 총 1,200만원 안에서 보증부 대출. 금리 4.0% 고정(사회적배려대상자는 1.9%), 보증료 0.5~1.0% 별도",
        rule={"ageMin": 19, "ageMax": 34, "annualIncomeMax": 3500},
        manual="취업준비생(대학생, 미취업청년), 중소기업 재직 1년 이하 사회초년생, 창업 1년 이내 청년사업자가 대상입니다.",
    ),
    "B55370100042": dict(
        name="미소금융 청년 미래이음 대출", level="국가", need="대출과 보증", interests=["money"],
        benefit="무담보·무보증 대출 최대 5백만원, 금리 4.5% 이내",
        rule={"ageMin": 19, "ageMax": 34},
        manual="차상위계층 이하, 개인신용평점 하위 20%, 근로장려금 신청자격 가운데 하나에 해당해야 합니다.",
    ),
    # ── 생활비, 건강, 문화 ──
    "161300000104": dict(
        name="K-패스", level="국가", need="교통과 문화", interests=["life"],
        benefit="월 15회 이상 대중교통을 타면 지출액의 일정 비율 환급(월 최대 60회). 청년층(만 19~34세)은 30%, 일반층은 20%",
        rule={"ageMin": 19},
        notes=["K-패스 사업에 참여하는 지자체에 주민등록이 되어 있어야 합니다."],
    ),
    "137100000239": dict(
        name="청년 문화예술패스", level="국가", need="교통과 문화", interests=["life"],
        benefit="공연(연극, 뮤지컬, 클래식, 콘서트 등), 전시, 영화 관람비 지원",
        rule={"ageMin": 19, "ageMax": 20},
        manual="'26년 기준 2006~2007년 출생자가 대상이고, 2025년 포인트 사용자는 신청할 수 없습니다.",
        notes=["지원 금액은 정부24에 적혀 있지 않습니다."],
    ),
    "611000019625": dict(
        name="서울청년문화패스", level="서울시", need="교통과 문화", interests=["life"],
        benefit="연극, 뮤지컬, 클래식, 전시 등 문화예술 관람에 쓰는 문화이용권 지원",
        rule={"seoul": True, "ageMin": 21, "ageMax": 27, "median": 150},
        manual="'26년 기준 2002~2005년생(21~24세)이 대상이고 의무복무 제대군인만 최대 3년까지 나이를 더 인정합니다. 생애 처음 받는 사람만 신청할 수 있습니다.",
        notes=["지원 금액은 정부24에 적혀 있지 않습니다."],
    ),
    "135200005045": dict(
        name="전국민 마음투자 지원", level="국가", need="마음과 건강", interests=["life"],
        benefit="심리 검사와 심리 상담 바우처. 회당 최소 50분, 120일 안에 총 8회. 본인 부담금은 소득에 따라 0%~30%",
        rule={},
        manual="상담센터나 의료기관에서 심리 상담이 필요하다고 인정받는 등 정해진 기준 가운데 하나에 해당해야 합니다(나이, 소득 기준 없음).",
    ),
    "611000019640": dict(
        name="서울마음편의점", level="서울시", need="마음과 건강", interests=["life"],
        benefit="외로움 자가 진단과 상담, 소통 공간. 종합사회복지관 17개소, 1인가구지원센터 2개소에서 운영",
        rule={"seoul": True},
    ),
    "B27000100029": dict(
        name="무료 소송대리 (청년 미취업자, 대학생)", level="국가", need="생활과 안전", interests=["life"],
        benefit="무료 법률상담과 무료 소송대리",
        rule={"work": ["미취업", "학생"]},
        manual="건강보험료 본인부담금 합산액이 기준 중위소득 125% 이하여야 합니다.",
    ),
}


def read_key() -> str:
    key = os.environ.get("PUBLIC_DATA_API_KEY", "")
    if not key and os.path.exists(".env.local"):
        for line in open(".env.local", encoding="utf-8"):
            if line.startswith("PUBLIC_DATA_API_KEY="):
                key = line.split("=", 1)[1].strip().strip('"').strip("'")
    if not key:
        sys.exit("PUBLIC_DATA_API_KEY가 없습니다(.env.local 또는 환경 변수).")
    return key


def fetch(sid: str, key: str) -> dict:
    k = key if "%" in key else urllib.parse.quote(key, safe="")
    cond = urllib.parse.quote("cond[서비스ID::EQ]", safe="")
    url = f"{API}?page=1&perPage=5&{cond}={sid}&serviceKey={k}"
    with urllib.request.urlopen(url, timeout=30) as res:
        body = json.load(res)
    rows = [r for r in body.get("data", []) if r.get("서비스ID") == sid]
    if not rows:
        sys.exit(f"{sid}: API 응답에 없습니다.")
    return rows[0]


def clean(text: str, limit: int = 0) -> str:
    t = re.sub(r"[ \t　]+", " ", (text or "").replace("\r", ""))
    t = "\n".join(line.strip() for line in t.split("\n") if line.strip())
    if limit and len(t) > limit:
        t = t[:limit].rstrip() + "… (전체 내용은 정부24에서 확인)"
    return t


def nums(text: str) -> set:
    return set(re.findall(r"\d+(?:\.\d+)?", (text or "").replace(",", "")))


def ymd(y: str, m: str, d: str) -> str:
    return f"{int(y):04d}-{int(m):02d}-{int(d):02d}"


def period(text: str):
    """신청기한 글에서 날짜 범위가 정확히 하나일 때만 (시작, 마감)을 돌려준다."""
    found = re.findall(r"(20\d\d)[.\-]\s*(\d{1,2})[.\-]\s*(\d{1,2})\.?\s*~\s*(20\d\d)[.\-]\s*(\d{1,2})[.\-]\s*(\d{1,2})", text or "")
    if len(found) != 1:
        return None
    a = found[0]
    return ymd(*a[:3]), ymd(*a[3:])


def how(row: dict) -> str:
    ways = [w.replace("기타 온라인신청", "온라인 신청").replace("정부24온라인신청", "정부24 온라인 신청").replace("방문신청", "방문 신청")
            for w in (row.get("신청방법") or "").split("||") if w and w != "직접입력"]
    parts = []
    if ways:
        parts.append(", ".join(ways))
    if (row.get("접수기관") or "").strip():
        parts.append("접수 " + clean(row["접수기관"]))
    tel = [t for t in (row.get("전화문의") or "").split("||") if t.strip()]
    if tel:
        who, _, number = tel[0].rpartition("/")
        # 담당자 개인 이름으로 적힌 문의처는 번호만 남긴다.
        if who and not re.search(r"센터|센타|과|청|부|재단|공단|팀|실|원", who):
            who = ""
        parts.append("문의 " + f"{who} {number}".strip())
    return ". ".join(parts) or "정부24에서 확인"


def main() -> None:
    today = datetime.date.today().isoformat()
    dump = None
    if "--dump" in sys.argv:
        dump = {r["서비스ID"]: r for r in json.load(open(sys.argv[sys.argv.index("--dump") + 1], encoding="utf-8"))}
    key = None if dump else read_key()

    out = []
    for sid, cfg in P.items():
        row = dump[sid] if dump else fetch(sid, key)
        source = " ".join(row.get(k) or "" for k in ("지원내용", "지원대상", "선정기준", "서비스목적요약"))
        missing = nums(cfg["benefit"]) - nums(source)
        if missing:
            sys.exit(f"{sid} {cfg['name']}: 요약에 쓴 숫자가 원문에 없습니다: {sorted(missing)}")

        due = clean(row.get("신청기한") or "")
        updated = (row.get("수정일시") or "")[:8]
        updated = f"{updated[:4]}-{updated[4:6]}-{updated[6:8]}" if len(updated) == 8 else ""
        item = {
            "id": f"g-{sid}",
            "name": cfg["name"],
            "level": cfg["level"],
            "need": cfg["need"],
            "interests": cfg["interests"],
            "agency": row["소관기관명"],
            "benefit": cfg["benefit"],
            "target": clean(row.get("지원대상") or "", 320),
            "how": how(row),
            "status": "기타",
            "statusText": f"신청기한: {due or '정부24에 적혀 있지 않음'}",
            "links": [{"label": "정부24", "url": row["상세조회URL"]}],
            "checkedAt": today,
            "rule": cfg["rule"],
            "notes": cfg.get("notes", []),
            "source": "정부24",
            "sourceUpdated": updated,
        }
        if cfg.get("manual"):
            item["manual"] = cfg["manual"]
        if (row.get("신청기한유형") or "") == "상시신청" or due == "상시신청":
            item["status"] = "상시"
        else:
            p = period(due)
            if p:
                item["status"] = "접수"
                item["opens"], item["deadline"] = p
        out.append(item)

    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    by = {}
    for p in out:
        by[p["level"]] = by.get(p["level"], 0) + 1
    print(len(out), by, "가져온 날", today, "(API)" if not dump else "(dump)")


if __name__ == "__main__":
    main()
