"""지원 제도 조사표(JSON)에 판정 규칙을 붙여 앱이 읽는 src/data/programs.json을 만든다.

사용: python -X utf8 scripts/build-programs.py <지원제도_YYMMDD.json 경로>

- 원본 표는 공식 누리집을 읽어 정리한 것이고(확인일이 행마다 있다), 이 스크립트는
  그 표의 "대상 요약"에 명시된 조건만 규칙으로 옮긴다. 표에 없는 조건은 넣지 않는다.
- 금액 단위는 만원이다. median은 기준 중위소득 대비 %(1인 가구 기준으로만 판정한다).
- hard 규칙으로 옮기기 애매한 조건은 notes(신청 전에 확인할 것)에 적는다.
- manual은 프로필로 판정할 수 없는 핵심 조건이다. 값이 있으면 "확인 필요"로 표시한다.
"""
import json
import re
import sys

NEED = {
    "1. 현금 지원과 급여": "월세와 현금",
    "2. 주택도시기금 대출과 청약통장": "대출과 보증",
    "3. 보증과 보증료 지원": "대출과 보증",
    "4. LH 공공임대": "공공임대와 청약",
    "5. 세금 혜택 (국세청)": "세금",
    "6. 전세사기 예방과 피해 지원": "계약 안전",
    "7. 청약 (청약홈)": "공공임대와 청약",
    "계약 안전": "계약 안전",
    "생활과 안전": "생활과 안전",
}
LEVEL = {"중앙정부와 공기업": "국가", "서울시": "서울시", "자치구": "자치구"}

YOUTH39 = {"ageMin": 19, "ageMax": 39}
YOUTH34 = {"ageMin": 19, "ageMax": 34}
RENT = ["월세", "전세"]

# 행 번호 -> (상태, 규칙, 확인할 것, manual, 그 밖의 덮어쓰기)
R = {
    0: ("마감", {**YOUTH34, "homeless": True, "housing": ["월세"], "median": 60, "assetMax": 12200},
        ["부모 가구(원가구) 소득이 기준 중위소득 100% 이하, 재산 4.7억원 이하여야 합니다(30세 이상 등은 부모 소득을 보지 않습니다).", "공공임대 거주자는 제외됩니다."], None, {}),
    1: ("상시", {"ageMin": 19, "ageMax": 29, "single": True},
        ["특별시, 광역시 안에서 부모와 따로 사는 경우는 원칙적으로 인정하지 않습니다."], "부모 가구가 주거급여 수급가구(기준 중위소득 48% 이하)일 때만 해당합니다.", {}),
    2: ("상시", {"median": 48}, ["소득인정액은 재산을 소득으로 환산해 더한 값입니다."], None, {}),
    3: ("상시", {**YOUTH34, "homeless": True, "annualIncomeMax": 5000, "assetMax": 34500},
        ["세대주(예비세대주 포함)여야 합니다.", "빌릴 집은 전용면적 85㎡ 이하, 보증금 3억원 이하여야 합니다."], None, {}),
    4: ("상시", {**YOUTH34, "homeless": True, "annualIncomeMax": 5000, "assetMax": 34500},
        ["단독 세대주(예비세대주 포함)여야 합니다.", "빌릴 집은 60㎡ 이하, 보증금 6,500만원, 월세 70만원 이하여야 합니다."], None, {}),
    5: ("상시", {"annualIncomeMax": 5000, "assetMax": 34500},
        ["우대형은 취업준비생, 사회초년생, 근로장려금 수급자 등이 대상입니다.", "집은 보증금 1억원 이하이고 월세 60만원 이하여야 합니다."], None, {}),
    7: ("상시", {**YOUTH34, "homeless": True, "annualIncomeMax": 7000},
        ["비과세 혜택은 총급여 3,600만원 이하 등 기준이 따로 있습니다."], None, {}),
    8: ("상시", {"ageMax": 39, "homeless": True, "annualIncomeMax": 7000, "assetMax": 51100},
        ["통장에 1년 이상 가입하고 1천만원 이상 납입해야 합니다."], "청년 주택드림 청약통장으로 청약에 당첨된 뒤에만 해당합니다.", {}),
    9: ("상시", {"ageMax": 39, "homeless": True, "annualIncomeMax": 7000},
        ["임차보증금이 7억원 이하(수도권)여야 합니다."], None, {}),
    10: ("상시", {"ageMax": 39, "homeless": True, "annualIncomeMax": 7000},
         ["임차보증금 1억원 이하, 월세 70만원 이하여야 합니다.", "주거급여 수급자는 제외됩니다."], None, {}),
    11: ("상시", {"homeless": True, "housing": RENT, "depositMax": 30000},
         ["전세보증금반환보증(HUG, HF, SGI)에 가입하고 보증료를 낸 뒤에 신청합니다.", "청년(만 19~39세)은 연소득 5천만원 이하여야 합니다. 그 밖의 나이는 기준이 다릅니다.", "지자체 예산이 떨어지면 일찍 마감합니다."], None, {}),
    12: ("상시", {"housing": RENT},
         ["수도권은 보증금 7억원 이하, 계약 기간 1년 이상, 공인중개사를 통해 맺은 계약이어야 합니다."], None, {}),
    13: ("상시", {"housing": RENT}, ["임대차보증금이 7억원 이하여야 합니다."], "한국주택금융공사 전세자금보증을 이용 중인 임차인만 해당합니다.", {}),
    14: ("접수", {**YOUTH39, "ageWaivedFor": ["학생", "미취업"], "single": True, "homeless": True},
         ["순위마다 소득과 자산 기준이 있습니다(3순위는 본인 월평균소득 100% 이하, 행복주택 청년 자산 기준).", "서울 26년 4차 예비입주자 모집 기준입니다."], None,
         {"opens": "2026-12-14", "deadline": "2026-12-16"}),
    15: ("접수", {**YOUTH39, "single": True, "homeless": True},
         ["지금은 1순위(수급자, 차상위 등)만 접수합니다.", "3순위는 본인 월평균소득 100% 이하이고 행복주택 청년 자산 기준을 충족해야 합니다."], None,
         {"deadline": "2026-12-31"}),
    16: ("접수", {**YOUTH39, "single": True, "homeless": True, "assetMax": 25100},
         ["소득은 도시근로자 월평균소득 100% 이하여야 합니다(1인 가구는 20%p 가산).", "자동차 가액 4,542만원 이하여야 합니다.", "서울가좌 행복주택 예비입주자 모집 기준입니다."], None,
         {"opens": "2026-12-14", "deadline": "2026-12-15"}),
    17: ("접수", {**YOUTH39, "ageWaivedFor": ["학생"], "single": True, "homeless": True},
         ["대학생과 대학원생이 우선이고, 그 밖의 만 19~39세 청년은 3순위입니다.", "접수 시작일은 확인하지 못했습니다."], None,
         {"deadline": "2026-12-16"}),
    18: ("기타", {"homeless": True, "median": 150, "assetMax": 34500}, ["무주택세대구성원이어야 합니다.", "확인일 기준으로 서울 공고가 없습니다."], None, {}),
    19: ("상시", {"work": ["근로"], "homeless": True, "housing": ["월세"], "annualIncomeMax": 8000},
         ["무주택 세대의 세대주가 대상입니다.", "전입신고가 되어 있어야 하고, 국민주택규모 또는 기준시가 4억원 이하 주택이어야 합니다."], None, {}),
    20: ("상시", {"work": ["근로"], "housing": ["월세"]}, ["집주인이 사업자가 아닌 경우에 해당합니다."], None, {}),
    21: ("상시", {"work": ["근로"], "homeless": True}, ["무주택 세대의 세대주, 85㎡ 이하 주택이 대상입니다."], "전세자금 대출 같은 주택 임차 차입금을 갚고 있을 때만 해당합니다.", {}),
    22: ("상시", {"work": ["근로"], "homeless": True, "annualIncomeMax": 7000, "account": True}, ["무주택 세대주와 그 배우자가 대상입니다."], None, {}),
    23: ("상시", {}, [], None, {}),
    24: ("상시", {}, [], None, {}),
    25: ("상시", {}, ["보증금 5억원 이하, 전입신고와 확정일자 등 네 가지 요건이 있습니다.", "반환보증 가입자는 적용에서 제외됩니다."], "전세사기 피해를 입었을 때만 해당합니다.", {}),
    26: ("상시", {}, [], "전세 피해를 입었을 때만 해당합니다.", {}),
    27: ("상시", {"homeless": True, "annualIncomeMax": 13000, "assetMax": 51100}, [], "보증금의 30% 이상을 피해 본 경우에만 해당합니다.", {}),
    28: ("상시", {**YOUTH39, "single": True, "neverOwned": True, "account": True, "accountMonths": 6, "accountPayments": 6},
         ["본인 소득이 도시근로자 월평균소득 140% 이하여야 하고, 부모 자산 기준이 있습니다.", "공고마다 접수합니다."], None, {}),
    29: ("상시", {"neverOwned": True, "account": True},
         ["5년 이상 소득세를 낸 이력이 있어야 합니다.", "민영주택은 소득 160% 이하이거나 부동산 가액 3억 3,100만원 이하여야 합니다.", "공공주택 생애최초에는 1인 가구 문구가 없습니다."], None, {}),
    30: ("상시", {"ageMin": 19, "account": True}, ["가점제에서 부양가족이 없으면 5점입니다."], None, {}),
    31: ("상시", {"ageMin": 19, "homeless": True}, ["청약통장은 쓰지 않습니다.", "공고마다 조건이 다릅니다."], None, {}),
    32: ("상시", {}, ["특별공급 1순위는 소득 100% 이하입니다.", "청년 특별공급 요건은 확인하지 못했습니다."], None, {}),
    33: ("마감", {"seoul": True, **YOUTH39, "homeless": True, "housing": ["월세"], "depositMax": 8000, "rentMax": 60, "medianMin": 48, "median": 150}, [], None, {"need": "월세와 현금"}),
    34: ("상시", {"seoul": True, **YOUTH39, "annualIncomeMax": 5000}, ["그 밖의 요건은 첨부 공고문에 있어 확인하지 못했습니다."], None, {"need": "대출과 보증"}),
    35: ("마감", {"seoul": True, **YOUTH39, "housing": RENT, "median": 150},
         ["2024.1.1. 이후 서울로 전입했거나 서울 안에서 이사하고 전입신고를 마친 가구가 대상입니다.", "거래금액 2억원 이하 전월세여야 합니다."], None, {"need": "월세와 현금"}),
    36: ("상시", {"seoul": True, "homeless": True, "housing": RENT, "depositMax": 30000},
         ["HUG, HF, SGI 반환보증에 가입하고 보증료를 낸 뒤에 신청합니다.", "청년(만 19~39세)은 연소득 5천만원 이하여야 합니다."], None, {"need": "대출과 보증"}),
    37: ("접수", {**YOUTH39, "homeless": True},
         ["공공임대 청년 계층은 미혼이고 순위별 소득, 자산 기준을 충족해야 합니다.", "공공임대는 2026년 모집이 끝났고, 민간임대는 단지마다 따로 모집합니다."], None,
         {"need": "공공임대와 청약", "opens": "2026-12-16", "deadline": "2026-12-20"}),
    38: ("마감", {**YOUTH39, "ageWaivedFor": ["학생", "미취업"], "single": True, "homeless": True}, ["순위마다 소득, 자산, 자동차 가액 기준이 있습니다."], None, {"need": "공공임대와 청약"}),
    39: ("마감", {**YOUTH39, "assetMax": 25100}, ["평균소득 100% 이하(1인 120%)여야 하고, 자동차 가액 4,542만원 이하여야 합니다."], None, {"need": "공공임대와 청약"}),
    40: ("마감", {"seoul": True, "ageMin": 18, "ageMax": 34, "work": ["근로"], "monthlyIncomeMax": 255},
         ["부모(기혼이면 배우자) 소득이 연 1억원 미만이고 재산이 9억원 미만이어야 합니다."], None, {"need": "월세와 현금"}),
    41: ("마감", {"seoul": True, **YOUTH34, "work": ["미취업"], "workMaybe": ["근로"], "median": 150},
         ["최종학력 졸업 후 미취업 상태여야 합니다.", "주 30시간 이하 또는 3개월 이하 단기 근로자는 신청할 수 있습니다."], None, {"need": "월세와 현금"}),
    42: ("상시", {"seoul": True, **YOUTH39}, ["제대군인은 최대 42세까지 가능합니다."], None, {"need": "생활과 안전"}),
    43: ("상시", {"seoul": True, "ageMin": 19}, ["30일권 청년 할인은 끝났고, 기후동행패스(교통비 환급)로 운영합니다."], None, {"need": "생활과 안전"}),
    44: ("상시", {"seoul": True, "housing": ["월세"], "median": 60, "assetMax": 20000}, ["민간 월세 주택, 고시원, 주거용 오피스텔 거주 가구가 대상입니다."], None, {"need": "월세와 현금"}),
    45: ("상시", {"solo": True}, ["서울에 살거나 살 예정인 1인 가구가 대상입니다."], None, {}),
    46: ("상시", {}, ["청년 임차보증금, 청년월세지원 상담은 하지 않습니다.", "화요일과 목요일 17~20시에는 전세사기 피해 상담만 합니다.", "2027년 1월(예상)까지 임시 이전 중입니다."], None, {}),
    48: ("상시", {}, ["서울에 있는 집을 계약하려는 사람이 대상입니다."], None, {}),
    49: ("마감", {}, [], None, {}),
    50: ("기타", {"solo": True}, [], "자치구마다 대상과 접수 여부가 다릅니다. 사는 구의 공지를 확인해야 합니다.", {}),
    51: ("상시", {"seoul": True}, [], None, {}),
    52: ("상시", {}, ["안심귀가 스카우트는 자치구 10곳만 운영합니다."], None, {}),
    53: ("마감", {"seoul": True, **YOUTH39}, [], None, {}),
    54: ("상시", {"solo": True}, ["서울에 살거나 직장, 학교가 서울인 1인 가구가 대상입니다.", "프로그램마다 따로 모집합니다."], None, {}),
    55: ("상시", {"seoul": True, "solo": True}, ["서울 안에서 이사하는 경우에 한합니다."], None, {}),
    56: ("기타", {"seoul": True, "solo": True, "housing": RENT, "median": 120}, ["예산이 남아 있는지는 확인하지 못했습니다."], None, {}),
    57: ("마감", {"district": "관악구", **YOUTH39, "homeless": True, "median": 150}, ["세대주여야 합니다."], None, {"need": "월세와 현금"}),
    58: ("기타", {"district": "관악구", "solo": True}, ["접수 중인지는 확인하지 못했습니다."], "범죄에 취약한 1인 가구가 대상입니다.", {"need": "생활과 안전"}),
    59: ("상시", {"district": "관악구", **YOUTH39}, ["관악구 안에서 7,500만원 이하 전월세 계약을 할 때 해당합니다."], None, {"need": "계약 안전"}),
    60: ("마감", {"district": "강남구", **YOUTH39}, ["2026.1.1. 이후 전입신고를 마친 청년 세대주가 대상입니다.", "소득 기준은 첨부 공고문에 있어 확인하지 못했습니다."], None, {"need": "월세와 현금"}),
    61: ("상시", {"district": "강남구", "solo": True},
         ["강남구에 살 예정인 1인 가구도 해당합니다.",
          "2026-12-14에 강남구청 누리집에서는 지금 운영 중이라는 안내를 찾지 못했습니다(서울시 1인가구 포털 내용 기준). 이용 전에 전화로 확인하세요."],
         None, {"need": "계약 안전"}),
    62: ("상시", {"district": "강남구", "solo": True}, ["예산이 남아 있는지는 확인하지 못했습니다."], "주거 취약 1인 가구(저층, 반지하 거주자)가 대상입니다.", {"need": "생활과 안전"}),
}
# 6: 주택도시기금 상품 목록에서 확인되지 않아 뺀다. 47: 별도 센터가 없고 46이 맡아 뺀다.
SKIP = {6, 47}


def parse_links(text: str) -> list:
    """"[이름](주소), [이름](주소)" 또는 "주소 , 주소" 꼴을 목록으로 바꾼다."""
    links = [{"label": m.group(1), "url": m.group(2)} for m in re.finditer(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", text)]
    if links:
        return links
    urls = re.findall(r"https?://[^\s,]+", text)
    return [{"label": "공식 페이지" if len(urls) == 1 else f"공식 페이지 {n + 1}", "url": u} for n, u in enumerate(urls)]


# 조사표의 제도명에 붙은 조사 메모를 뗀 표시용 이름
NAME = {
    1: "주거급여 청년 분리지급",
    2: "주거급여",
    8: "청년 주택드림 디딤돌 대출",
    36: "전세보증금반환보증 보증료 지원 (서울시)",
    43: "기후동행패스",
    51: "건강동행 서비스 (병원 안심동행)",
}


def clean_name(i: int, name: str) -> str:
    if i in NAME:
        return NAME[i]
    return name.replace("(추가) ", "").replace(" (추가)", "").strip()


def main() -> None:
    src = sys.argv[1]
    rows = json.load(open(src, encoding="utf-8"))
    out = []
    # "위와 같음"으로 적힌 칸은 바로 위 행의 값으로 채운다.
    for i, row in enumerate(rows):
        for key in ("운영 기관", "공식 페이지 주소"):
            if row[key].strip() == "위와 같음":
                row[key] = rows[i - 1][key]
    for i, row in enumerate(rows):
        if i in SKIP:
            continue
        status, rule, notes, manual, extra = R[i]
        item = {
            "id": f"p{i:02d}",
            "name": clean_name(i, row["제도명"]),
            "level": LEVEL[row["주체"]],
            "need": extra.get("need") or NEED[row["묶음"]],
            "agency": row["운영 기관"],
            "benefit": row["지원 내용"],
            "target": row["대상 요약"],
            "how": row["신청 시기와 방법"],
            "status": status,
            "statusText": row["현재 상태"],
            "links": parse_links(row["공식 페이지 주소"]),
            "checkedAt": row["확인일"],
            "rule": rule,
            "notes": notes,
        }
        if manual:
            item["manual"] = manual
        for key in ("opens", "deadline"):
            if key in extra:
                item[key] = extra[key]
        out.append(item)
    json.dump(out, open("src/data/programs.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    by = {}
    for p in out:
        by[p["level"]] = by.get(p["level"], 0) + 1
    print(len(out), by)


if __name__ == "__main__":
    main()
