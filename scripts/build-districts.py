"""강남구, 서초구, 송파구 구청 누리집에서 조사한 청년 제도를 앱이 읽는 src/data/programs-districts.json으로 만든다.

사용: python -X utf8 scripts/build-districts.py <조사 원문 폴더>

- 조사 원문은 aside_조사원문_261214_강남.md, _서초.md, _송파.md 세 파일이다(공공 혜택 단위의 자료 폴더).
  2026-12-14에 구청과 구 산하 기관의 공식 누리집을 읽어 공식 문구를 그대로 옮긴 것이다.
- 아래 표 D의 src는 (구, 원문의 제도 번호)다. 요약에 쓴 숫자가 원문의 그 제도 구간에 없으면 멈춘다.
  금액이나 날짜를 옮기다 틀리는 것을 여기서 잡는다. 원문에 없는 숫자를 써야 하면 extra에 근거와 함께 적는다.
- 규칙(rule)에는 공식 문구에 적힌 조건만 옮긴다. 거주 기간, 다자녀, 세대주처럼 프로필로 판정할 수 없는
  핵심 조건은 manual에 적어 "확인 필요"로 보이게 한다.
- 구에 살아야 한다고 적힌 제도만 district 규칙을 건다. "구민 우대", "구민 우선선발"처럼 거주가 요건이 아닌
  제도는 districtPreferred에 구 이름을 적는다(다른 곳에 살면 "확인 필요"로 보인다).
- replaces는 이 제도가 대신하는 옛 제도의 id다(서울시 포털에서 옮긴 내용을 구청 누리집 내용으로 바꿀 때).
"""
import json
import pathlib
import re
import sys

AT = "2026-12-14"
Y39 = {"ageMin": 19, "ageMax": 39}
NONE_2027 = "2027년 일정은 아직 공지되지 않았습니다"

GN = "https://www.gangnam.go.kr"
SC = "https://www.seocho.go.kr"
SP = "https://www.songpa.go.kr"

D = [
    # ── 강남구 ──
    dict(
        id="d-gn-testfee", src=("강남", 1), name="강남구 미취업 청년 어학·자격증 응시료 지원",
        need="취업 지원", interests=["job"],
        agency="강남구 일자리정책과 청년정책팀 (02-3423-5598)",
        benefit="2026년에 응시한 어학시험, 국가(공인)자격증 시험, 한국사능력검정시험 응시료를 1인당 최대 20만원까지 실비 지원. 신청 횟수와 합격 여부 제한 없음",
        target="신청일 기준 강남구에 거주하는 미취업 청년(19세~39세). 건강보험 가입자가 계약기간과 근로시간 증명서류를 내지 않으면 취업자로 봅니다",
        how="이메일(gnyouth@gangnam.go.kr) 제출. 방문 제출은 받지 않습니다",
        status="마감",
        statusText=f"예산 소진으로 2026. 12. 7.에 접수 마감(마감 뒤 신청은 예비 대기자로 관리). {NONE_2027}",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz02/list.do?mid=youthgn_biz02"),
               ("마감 공고", f"{GN}/notice/view.do?not_ancmt_mgt_no=66312&mid=ID05_040201")],
        rule={"district": "강남구", **Y39, "work": ["미취업"], "workMaybe": ["근로", "학생"]},
        notes=["서울시 청년수당, 국민취업지원제도 참여수당, 다른 자치구의 응시료 지원과 중복해서 받을 수 없습니다."],
    ),
    dict(
        id="d-gn-moving", src=("강남", 2), name="강남구 청년 부동산 중개보수 및 이사비 지원", replaces="p60",
        need="월세와 현금", interests=["rent"],
        agency="강남구 주택과 (02-3423-6047, 6064)",
        benefit="부동산 중개보수와 이사비용을 최대 40만원 한도 안에서 실비 지원. 생애 1회이고 둘 중 한 가지만 신청해도 됩니다. 지원 규모 110명, 소득이 낮은 순으로 선정",
        target="'26.1.1. 이후 강남구로 전입했거나 관내에서 이사한 뒤 전입신고를 마친 만 19~39세 청년 세대주. 거래금액 3억원 이하 전월세에 살고 세대주와 세대원이 모두 무주택. 소득은 가구당 기준 중위소득 150% 초과 ~ 170% 이하이고, 150% 이하이면서 거래금액 2억원 초과 ~ 3억원 이하인 경우도 포함",
        how="이메일(housing2026@gangnam.go.kr) 또는 방문, 우편 접수",
        status="마감",
        statusText=f"2026년 접수 마감(2026. 10. 16. ~ 12. 4.). {NONE_2027}",
        links=[("강남청년누리 공지", f"{GN}/office/youthgn/board/youthgn_notice/258/view.do?mid=youthgn_notice"),
               ("공고문 미리보기", f"{GN}/file/1/get/93d8bdde-87b6-4c15-b1a3-519e5f2631c3/preview.do")],
        rule={"district": "강남구", **Y39, "homeless": True, "median": 170},
        manual="2026. 1. 1. 이후 강남구로 전입했거나 구 안에서 이사한 뒤 전입신고를 마친 세대주여야 합니다.",
        notes=["소득은 2026년 9월분 건강보험료 고지금액으로 판정합니다. 기준 중위소득 150% 이하인 가구는 거래금액이 2억원 초과 ~ 3억원 이하일 때만 해당합니다.",
               "외국인, 재외국민은 대상이 아닙니다.",
               "2027년 예산안 보도자료(2026-11-09)에 이 사업을 확대한다고 적혀 있지만, 구의회 심의(12월 17일까지) 전이라 확정된 내용이 아닙니다."],
    ),
    dict(
        id="d-gn-loan", src=("강남", 3), name="강남구 신혼부부·청년 전월세 대출이자 지원 (청년)",
        need="대출과 보증", interests=["rent"],
        agency="강남구 주택과 공동주택관리팀 (02-3423-6047)",
        benefit="전월세자금 대출이자를 연 2%, 연 최대 200만원까지 지원(대출 1억원 이내, 최장 3년). 연소득 4천만원 이하는 200만원, 4천만원 초과 ~ 6천만원 이하는 180만원",
        target="강남구에 거주하는 만 19세 이상 만 39세 이하 무주택 청년, 연소득 6천만원 이하. 집은 강남구에 있고 전용면적 또는 계약면적 60㎡ 이하이거나 보증금 3억 이하",
        how="강남구청 제1별관 1층 주택과 방문, 우편 또는 이메일(housing2026@gangnam.go.kr) 신청",
        status="마감",
        statusText=f"2026년 1차(3. 9. ~ 4. 10.)와 2차(8월 18일 ~ 9월 17일) 접수 마감. {NONE_2027}",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz02/list.do?mid=youthgn_biz02"),
               ("2차 모집 보도자료", f"{GN}/board/B_000031/1075240/view.do?mid=ID01_0313")],
        rule={"district": "강남구", **Y39, "homeless": True, "annualIncomeMax": 6000},
        notes=["금융기관에서 전월세자금 대출을 받은 사람이 대상입니다.",
               "기초생활수급자, 공공임대주택 거주자, 주택도시기금 전세자금 대출자는 제외됩니다.",
               "신청서류 목록은 구청 고시공고에 있는데, 공고가 내려가 확인하지 못했습니다."],
    ),
    dict(
        id="d-gn-bus", src=("강남", 4), name="강남구 청년 교통비 지원",
        need="교통과 문화", interests=["life"],
        agency="강남구 교통행정과 (02-3423-6377)",
        benefit="시내버스, 마을버스, 지하철 이용금액을 분기마다 6만원 한도로 환급(연간 240,000원)",
        target="강남구에 주민등록을 두고 있는 19~24세 청년. 모바일티머니로 1인 1카드를 써야 하고 K패스와 기후동행카드는 대상 카드에서 제외",
        how="모바일티머니 앱을 설치하고 강남구 교통비지원 누리집(greenbus.gangnam.go.kr)에 가입한 뒤, 분기별(3, 6, 9, 12월) 1~10일에 지원금 신청",
        status="상시",
        statusText="가입은 상시, 지원금 신청은 분기별(3, 6, 9, 12월) 1~10일. 12월 신청 기간은 지났습니다",
        links=[("강남구 교통비지원 누리집", "https://greenbus.gangnam.go.kr/trans/129/conts/article"),
               ("강남청년누리 안내", f"{GN}/office/youthgn/board/youthgn_notice/55/view.do?mid=youthgn_notice")],
        rule={"district": "강남구", "ageMin": 19, "ageMax": 24},
        notes=["거주 기간 조건과 소득 조건은 안내 페이지에 없습니다."],
    ),
    dict(
        id="d-gn-schol", src=("강남", 5), name="강남형 장학사업 (다자녀 가정 대학생)",
        need="장학금과 학자금", interests=["campus"],
        agency="강남구 교육지원과 (02-3423-5276~7)",
        benefit="다자녀 가정 대학생에게 1인 200만원(2026년 선발규모 154명). 소득과 상관없이 지원",
        target="공고일 기준 1년 이상 강남구에 주민등록이 되어 있는 다자녀 가정 대학생",
        how="대학생 본인 또는 학부모가 거주지 동 주민센터에 방문 접수. 신청서식은 강남구 누리집 공고문 참조",
        status="마감",
        statusText="2026년 접수 마감(2026. 2. 20. ~ 2. 26.). 2026년 하반기와 2027년 일정은 확인하지 못했습니다",
        links=[("강남구 소식", f"{GN}/board/broadcast/4751/view.do?mid=ID01_0305"),
               ("보도자료", f"{GN}/board/B_000031/1075052/view.do?mid=ID01_0313")],
        rule={"district": "강남구", "work": ["학생"]},
        manual="다자녀 가정의 대학생이고, 공고일 기준 1년 이상 강남구에 주민등록이 되어 있어야 합니다.",
        notes=["성적 기준과 제외 대상은 고시공고 원문에 있는데, 공고가 내려가 확인하지 못했습니다."],
    ),
    dict(
        id="d-gn-intern", src=("강남", 6), name="강남구 청년 행정인턴",
        need="취업 지원", interests=["job"],
        agency="강남구 일자리정책과 청년정책팀 (02-3423-5574)",
        benefit="구청, 도시관리공단, 문화재단, 복지관 등 13개소에서 일하며 실무경험을 쌓는 인턴. 2026년 2차 공고 기준 시급 12,121원, 월급 2,533,289원(월 근로시간 209시간 기준)",
        target="공고일 기준 강남구에 주민등록이 되어 있는 19세~39세 미취업 청년(2026년 15명)",
        how="이메일 제출. 방문과 우편은 받지 않습니다",
        status="마감",
        statusText=f"2026년 1차(2. 4. ~ 2. 20.)와 2차(2026. 5. 19. ~ 5. 29.) 접수 마감. {NONE_2027}",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz01/list.do?mid=youthgn_biz01"),
               ("2차 공고문 미리보기", f"{GN}/file/1/get/5c37bd2a-f91e-44c2-9355-d5ce4b84dff9/preview.do")],
        rule={"district": "강남구", **Y39, "work": ["미취업"], "workMaybe": ["학생"]},
        notes=["대학, 대학원 재학생은 제외됩니다. 휴학생, 방송통신대, 야간대학 재학생은 참여할 수 있습니다.",
               "최근 1년 안에 강남구 일자리 사업에 참여한 사람은 제외됩니다."],
    ),
    dict(
        id="d-gn-academy", src=("강남", 7), name="강남구 혁신인재육성 아카데미",
        need="취업 지원", interests=["job"],
        agency="강남구 일자리정책과 일자리정책팀 (02-3423-5565)",
        benefit="4차산업, 유망 신직업 분야 직업훈련(3~4개월)과 취업연계 지원. 교육비는 전액 무료이고 월별 출석률이 80% 이상이면 훈련장려금 50만원(고등학생 제외)",
        target="강남구 거주 미취업 청년(19세~39세)과 특성화고 3학년 학생",
        how="서류, 기초소양테스트, 면접 순으로 선발. 접수 방법은 안내 페이지에 없어 미확인",
        status="마감",
        statusText=f"2026년 과정 종료(5월 모집, 교육 2026. 6. ~ 9.). {NONE_2027}",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz04/list.do?mid=youthgn_biz04")],
        rule={"district": "강남구", **Y39, "work": ["미취업"], "workMaybe": ["학생"]},
        notes=["2026년 모집 공고 원문은 공식 누리집에서 찾지 못했습니다."],
    ),
    dict(
        id="d-gn-mind", src=("강남", 9), name="강남구 마음건강검진 및 상담지원",
        need="마음과 건강", interests=["life"],
        agency="강남구보건소 건강관리과 정신건강팀 (02-3423-7296)",
        benefit="강남구 지정 마음건강 검진기관에서 받는 검진과 상담 비용을 연간 3회, 1인당 총 8만원까지 지원(1차 4만원, 2차 2만원, 3차 2만원)",
        target="강남구민 중 당사자가 동의한 사람(19세 이상). 내원 당시 정신건강의학과 치료 중이거나 1년 이내에 이 사업에 참여한 사람은 지원받을 수 없습니다",
        how="의료기관에 방문 전 예약(신분증 지참), 전문의 상담, 정보제공동의서 작성. 비용은 검진기관이 보건소에 청구합니다",
        status="상시",
        statusText="상시(기간 표기 없음). 지정 의료기관에 예약하고 이용합니다",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz03/list.do?mid=youthgn_biz03")],
        rule={"district": "강남구", "ageMin": 19},
        notes=["검진 사업이라 약제비는 지원에 포함되지 않습니다.", "지정 의료기관 목록은 강남구보건소 누리집에서 확인합니다."],
    ),
    dict(
        id="d-gn-lounge", src=("강남", 10), name="청년 취업 강남라운지 (강남 취창업허브센터)",
        need="취업 지원", interests=["job"],
        agency="강남 취창업허브센터 청년 취업 강남라운지 (070-7706-6114)",
        benefit="스터디룸, AI 면접실, 공유라운지를 쓸 수 있고 현직자 1:1 멘토링, 맞춤형 취업특강, 취업정보를 제공",
        target="구직 중인 청년. 거주 조건과 소득 조건은 안내 페이지에 적혀 있지 않습니다",
        how="강남 취창업허브센터 누리집에서 신청. 운영시간은 평일 09:00~20:00, 주말과 공휴일 09:00~18:00(열린공간만 이용 가능)",
        status="상시",
        statusText="상시 운영. 재테크 특강(2026. 12. 21. 온라인)은 2026. 12. 17.까지 접수",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz01/list.do?mid=youthgn_biz01"),
               ("특강 공지", f"{GN}/office/youthgn/board/youthgn_notice/262/view.do?mid=youthgn_notice")],
        rule={"work": ["미취업"], "workMaybe": ["학생", "근로"]},
        manual="거주 조건이 안내 페이지에 적혀 있지 않습니다. 강남구 밖에 살면 이용할 수 있는지 센터에 확인하세요.",
        notes=["재테크 특강은 만 19~39세 청년이 대상입니다."],
    ),
    dict(
        id="d-gn-single", src=("강남", 11), name="강남구 1인가구 커뮤니티센터",
        need="생활과 안전", interests=["life"],
        agency="강남구 1인가구 커뮤니티센터 (02-552-1101), 강남구 복지정책과 복지자원팀 (02-3423-5793)",
        benefit="1인가구 커뮤니티 공간, 소모임 활동, 자립지원 프로그램 제공. 개인심리상담은 대면 또는 비대면으로 10회기, 회기당 50분 지원",
        target="강남구 거주 1인가구. 센터 멤버십은 강남구 생활권 1인가구(G멤버십)와 그 외 1인가구(이웃멤버십)로 나뉩니다",
        how="센터 누리집(gangnam1.org) 또는 카카오톡 채널 '강남구1인가구커뮤니티센터'",
        status="상시",
        statusText="연중 운영. 프로그램마다 접수 기간이 다릅니다",
        links=[("강남청년누리 사업소개", f"{GN}/office/youthgn/board/youthgn_biz03/list.do?mid=youthgn_biz03"),
               ("센터 누리집 프로그램", "https://www.gangnam1.org/main/sub.html?pageCode=10")],
        rule={"district": "강남구", "solo": True},
        notes=["강남구에 살지 않는 1인가구는 이웃멤버십 대상입니다. 이웃멤버십으로 쓸 수 있는 범위는 확인하지 못했습니다.",
               "프로그램 신청에 로그인이 필요한지는 확인하지 못했습니다."],
    ),
    # ── 서초구 ──
    dict(
        id="d-sc-testfee", src=("서초", 1), name="서초청년 자격증 응시료 지원",
        need="취업 지원", interests=["job"],
        agency="서초구 아동청년과 (02-2155-8981)",
        benefit="2026.1.1. 이후 치른 시험의 응시료를 1인당 최대 20만원까지 실비 지원. 연간 20만원 한도 안에서 분기별로 나눠 신청할 수 있고, 25년 수혜자도 26년에 신청 가능",
        target="19세~39세(1986.1.1.生 ~ 2007.12.31.生), 2026.1.1. 이전부터 서초구에 주민등록상 주소지를 둔 사람, 신청일 기준 미취업이며 사업자등록사실이 없는 사람. 주 26시간 또는 고용보험 가입 3개월 이하 단기근로자는 근로계약서를 내면 지원 가능",
        how="서초구청 누리집에서 신청서를 작성하고 제출서류를 올립니다",
        status="접수", opens="2026-11-02", deadline="2026-12-15",
        statusText="4분기 신청 기한은 2026. 12. 15.(화)까지(11.2. ~ 12.15). 예산이 소진되면 기한 전에 마감될 수 있습니다. 2027년 일정은 미확인",
        links=[("서초구청 신청 안내", f"{SC}/site/seocho/ex/online/OnlineListF.do?ocIdx=testfee")],
        rule={"district": "서초구", **Y39, "work": ["미취업"], "workMaybe": ["근로", "학생"]},
        manual="2026. 1. 1. 이전부터 서초구에 주민등록을 두고 있어야 합니다.",
        notes=["의무복무 제대군인은 군복무 기간만큼(최대 3년) 나이 상한이 늘어납니다.",
               "다른 지자체 지원금 사업, 서울 청년수당, 국민취업지원제도에 참여 중이면 제외됩니다.",
               "지원 대상 시험 목록은 첨부 파일에 있어 확인하지 못했습니다."],
    ),
    dict(
        id="d-sc-intern", src=("서초", 2), name="서초 청년인턴지원사업",
        need="취업 지원", interests=["job"],
        agency="서초구 아동청년과 청년지원팀 (02-2155-6688, 8979)",
        benefit="참여 기업에서 3개월 인턴(2026년 9월 ~ 12월 중). 인턴비 1인 월 2,156,880원(세전), 4대보험 가입",
        target="19세 ~ 39세 구직을 희망하는 청년(서초구민 우대). 인턴활동 개시일 기준 취업 상태이거나 사업자등록증이 있으면 참여할 수 없습니다",
        how="신청서를 메일로 제출(주소는 공고문 참조)",
        status="마감",
        statusText="2026년 하반기 접수 마감(2026. 8. 12. ~ 9. 2.). 2027년 일정은 미확인",
        links=[("서초구청 공고", f"{SC}/site/seocho/ex/bbs/View.do?cbIdx=57&bcIdx=410713")],
        rule={**Y39, "work": ["미취업"], "workMaybe": ["학생"], "districtPreferred": "서초구"},
        notes=["서초구민을 우대합니다. 거주지를 자격 요건으로 적은 문구는 없습니다.",
               "제대군인은 군복무 기간만큼(최대 3년) 나이 상한이 늘어납니다.",
               "급여는 기업별 운영 여건에 따라 일부 다를 수 있습니다."],
    ),
    dict(
        id="d-sc-winter", src=("서초", 3), name="서초구 겨울방학 행정인턴 (대학생)",
        need="취업 지원", interests=["job", "campus"],
        agency="서초구 자치행정과 (02-2155-8618)",
        benefit="구청에서 행정업무 보조(2027. 1. 4. ~ 1. 29., 총 20일, 주 5일 하루 5시간). 보수는 1일 63,785원(생활임금 12,757원 × 5시간)이고 만근하면 주휴수당을 줍니다",
        target="국내 대학교 재학생(휴학생, 대학원생 제외)으로, 서초구에 거주(주민등록 기준)하는 대학생이거나 서초구에 거주하는 사람의 대학생 자녀. 일반선발 24명, 특별선발 6명",
        how="서초구청 누리집(www.seocho.go.kr)에서 인터넷 접수",
        status="마감",
        statusText="접수 마감(2026. 11. 18. ~ 11. 27.). 2027년 여름방학 일정은 미확인",
        links=[("서초구청 공고", f"{SC}/site/seocho/ex/bbs/View.do?cbIdx=57&bcIdx=412840")],
        rule={"work": ["학생"]},
        manual="본인 또는 부모가 서초구에 주민등록을 두고 있는 국내 대학교 재학생이어야 합니다(휴학생, 대학원생 제외).",
        notes=["특별선발은 국민기초생활수급권자, 차상위계층, 등록장애인, 다문화가정 자녀, 국가유공자 자녀, 북한이탈주민인 청년(만19세 이상 ~ 34세 이하)이 대상입니다."],
    ),
    dict(
        id="d-sc-loan", src=("서초", 4), name="서초구 신혼부부·청년 전월세 보증금 대출이자 지원 (청년)",
        need="대출과 보증", interests=["rent"],
        agency="서초구 공동주택관리과 아파트지원팀 (02-2155-7337)",
        benefit="전월세 보증금 대출 잔액의 연 2% 이내, 매년 최대 100만원 지원. 연 1회, 가구당 최대 3년",
        target="만 19세 ~ 만 39세 이하(1986.3.10. ~ 2007.3.9.), 공고일 기준 단독거주자(미혼), 서초구 소재 무주택자, 연소득 6천만원 이하. 집은 전용 또는 계약면적 60㎡ 이하 또는 보증금 3억 이하이고, 주민등록상 주소와 임대차 계약서 주소가 같아야 합니다",
        how="서초구청 공동주택관리과 방문 또는 우편 접수(우편은 신청기간 안에 도착해야 유효)",
        status="마감",
        statusText="2026년 접수 마감(2026.3.10. ~ 2026.3.31.). 2026년 2차 공고는 찾지 못했고 2027년 일정은 미확인",
        links=[("서초구청 공고", f"{SC}/site/seocho/ex/bbs/View.do?cbIdx=57&bcIdx=407777")],
        rule={"district": "서초구", **Y39, "single": True, "solo": True, "homeless": True, "annualIncomeMax": 6000},
        notes=["금융기관에서 전월세 보증금 대출을 받은 사람이 대상입니다.",
               "기초생활보장수급자(생계, 의료, 주거급여), 공공임대주택 거주자, 주택도시기금 전세자금 대출(버팀목 대출 등)을 받은 사람은 제외됩니다.",
               "서울시 신혼부부 청년 전월세 대출이자 지원처럼 다른 지자체의 비슷한 사업을 받은 가구는 제외됩니다.",
               "신청이 몰리면 가점배점표로 지원 대상을 정합니다."],
    ),
    dict(
        id="d-sc-care", src=("서초", 7), name="서초1인가구지원센터 생활돌봄 (이사 지원, 수리비)",
        need="생활과 안전", interests=["life", "rent"],
        agency="서초1인가구지원센터 (02-2155-8281), 서초구 아동청년과 (02-2155-8898)",
        benefit="싱글 익스프레스: 전월세 이사하는 1인가구에 전문 포장 인력과 이사차량(1.5톤) 지원(1.5톤 초과분은 자부담). 서리풀 뚝딱이: 집 안의 소규모 수선, 수리비 15만원 지원",
        target="전용면적 33㎡ 이하 전월세에 사는(이사하는) 중위소득 170% 이하 서초구 1인가구. 이사는 서초구 관내 이사와 서울시 다른 자치구에서 서초구로 전입하는 경우를 지원. 생계 및 의료급여 수급자는 신청할 수 없습니다",
        how="서초1인가구지원센터 누리집(www.seochosingle.net)에 회원가입 후 신청. 이사는 희망일 20일 전에 신청해야 합니다",
        status="마감",
        statusText="2026년 신청 마감(2026년 12월 11일). 2027년 일정은 미확인",
        links=[("서초구청 1인가구 지원센터", f"{SC}/site/seocho/04/10402011400002019061811.jsp"),
               ("센터 마감일 공지", "https://www.seochosingle.net/bbs/base/view.do?&bbs_cd=002&SNTNC_NO=464")],
        rule={"district": "서초구", "solo": True, "median": 170, "housing": ["월세", "전세"]},
        notes=["서울의 다른 구에서 서초구로 전입하는 이사도 지원 대상입니다.", "2026년 수리분은 2027년에 신청할 수 없습니다."],
    ),
    dict(
        id="d-sc-checkup", src=("서초", 8), name="청년서초 건강검진",
        need="마음과 건강", interests=["life"],
        agency="서초구 의료지원과 건강검진센터 (02-2155-8166, 8336), 방배보건지소 (02-2155-8154, 8155)",
        benefit="무료 건강검진(연 1회). 신체계측, 흉부방사선, 소변검사, 혈액검사(간·신장기능, 이상지질혈증, 공복혈당, 빈혈, A형간염, 갑상선기능 등)",
        target="만 19세 ~ 만 39세 서초구민(1인가구)",
        how="검진 당일 오전 9시~11시에 서초구보건소 또는 방배보건지소 방문(예약 없이 당일 검진). 신분증과 주민등록등본을 가져가고 전날 밤 10시 이후에는 공복을 유지합니다",
        status="상시",
        statusText="상시(검진 당일 오전 9시~11시 방문)",
        links=[("서초구보건소 건강검진", f"{SC}/site/sh/05/10502010000002015070903.jsp")],
        rule={"district": "서초구", **Y39, "solo": True},
        notes=["방배보건지소에서는 신체계측을 하지 않습니다."],
    ),
    dict(
        id="d-sc-mind", src=("서초", 9), name="서초구마음건강센터 정신과 전문의 무료상담",
        need="마음과 건강", interests=["life"],
        agency="서초구마음건강센터 (02-2155-8215)",
        benefit="우울, 불안 등 마음건강 문제를 정신과 전문의가 무료로 상담(1회 약 40분). 센터 사업 안내에는 무료상담 3회 지원(상담비 지원, 약값 자기부담)으로, 센터 공지에는 1회기 무료 상담으로 적혀 있어 횟수는 예약할 때 확인해야 합니다",
        target="우울, 불안 등 정신과적 상담이 필요한 서초구민. 나이와 소득 조건은 적혀 있지 않습니다",
        how="전화 예약만 가능(02-2155-8215). 매주 월요일, 화요일 오후 14:00 ~ 17:00",
        status="상시",
        statusText="상시(매주 월요일, 화요일 오후). 종료일 문구는 없습니다",
        links=[("센터 사업 안내", "http://scgmhc.or.kr/main/?mc_code=1112"),
               ("센터 공지", "http://scgmhc.or.kr/modules/board/bd_view.html?id=notice&no=6735")],
        rule={"district": "서초구"},
        notes=["동네의원과 연계한 3회 상담의 신청 방법과 기간은 확인하지 못했습니다."],
    ),
    dict(
        id="d-sc-counsel", src=("서초", 10), name="서리풀 카운슬러 (서초구 1인가구 심리·법률·재정 상담)",
        need="마음과 건강", interests=["life"],
        agency="서초1인가구지원센터 (02-2155-8281), 서초구 아동청년과 (02-2155-8898)",
        benefit="개인 전문 심리상담(연 6회), 심리검사와 해석상담(연 1회), 야간 심리 전화 상담(연 3회 예약), 공익 변호사 법률 전화 상담(연 2회), 은행권 전문가 재정·세무 상담(각 연 1회), 서초주거안심종합센터 주거 상담(연 3회)",
        target="서초구 거주 1인가구. 나이와 소득 조건은 없습니다",
        how="서초1인가구지원센터 누리집(www.seochosingle.net)에 회원가입 후 신청",
        status="기타",
        statusText="신청 기간 문구가 없어 미확인(2026년 마감일 안내에는 들어 있지 않습니다)",
        links=[("서초구청 1인가구 지원센터", f"{SC}/site/seocho/04/10402011400002019061811.jsp"),
               ("센터 누리집", "https://www.seochosingle.net/prog/spt.do?LRGE_CL=41")],
        rule={"district": "서초구", "solo": True},
        notes=["구청 안내에는 센터의 지원대상이 '서초구 생활권(거주 및 직장 등) 1인가구'로 적혀 있어, 서초구에서 일하는 1인가구도 해당할 수 있습니다."],
    ),
    dict(
        id="d-sc-academy", src=("서초", 12), name="서초 청사진 아카데미 (1:1 취업컨설팅, 직무캠프)",
        need="취업 지원", interests=["job"],
        agency="서초구 아동청년과 (02-2155-8770)",
        benefit="국문·영문 자기소개서 또는 면접 1:1 컨설팅(1인 60분)과 현직자와 함께하는 직무캠프. 2026년 컨설팅 300명, 직무캠프 130명",
        target="만19세 ~ 만39세 청년(서초구민 우선선발)",
        how="구청 안내 페이지의 링크로 구글폼 작성",
        status="마감",
        statusText="2026년 과정 종료(컨설팅 2026.3.16. ~ 2026.10.21., 직무캠프 5월~9월). 2027년 일정은 미확인",
        links=[("서초구청 안내", f"{SC}/site/seocho/04/10426050400002025070809.jsp")],
        rule={**Y39, "districtPreferred": "서초구"},
        notes=["서초구민을 우선 선발합니다. 안내 페이지의 모집 인원은 '서초구 청년 430명'으로 적혀 있습니다."],
    ),
    # ── 송파구 ──
    dict(
        id="d-sp-testfee", src=("송파", 1), name="송파구 청년 어학·자격시험 응시료 지원",
        need="취업 지원", interests=["job"],
        agency="송파구 경제진흥과 청년일자리팀 (02-2147-4910)",
        benefit="2026. 1. 1. 이후 응시한 어학, 한국사, 국가자격, 국가공인 민간자격 시험 응시료를 10만원 한도로 실비 지원(생애 1회). 그해에 치른 시험을 합산해 1회만 신청할 수 있습니다(분할신청 불가)",
        target="신청일 기준 19~39세 청년(외국인 제외)으로 신청일 현재까지 1년 이상 송파구에 주민등록이 되어 있고, 미취업이며 사업자등록사실이 없는 사람. 단기근로청년(3개월 이하 근로계약 또는 주 26시간 이하 근로자)은 증빙자료를 내면 지원 가능",
        how="송파구청 누리집에서 신청한 뒤 증빙자료를 메일로 제출",
        status="마감",
        statusText=f"2026년 하반기 추가모집 마감(2026. 11. 23. ~ 11. 27.). {NONE_2027}",
        links=[("송파구청 신청 안내", f"{SP}/www/tsfspStep1.do?key=6242&")],
        rule={"district": "송파구", **Y39, "work": ["미취업"], "workMaybe": ["근로", "학생"]},
        manual="신청일 현재까지 1년 이상 송파구에 주민등록이 되어 있어야 합니다.",
        notes=["국민취업지원제도, 서울시 청년수당 등 비슷한 사업과 중복해서 받을 수 없습니다.",
               "지원 대상 시험 종류는 첨부 공고문에 있어 확인하지 못했습니다."],
    ),
    dict(
        id="d-sp-jeonse", src=("송파", 3), name="송파구 전세피해자·전세사기피해자등 지원사업",
        need="계약 안전", interests=["house", "rent"],
        agency="송파구 부동산정보과 부동산행정팀 (02-2147-3074)",
        benefit="월세비, 이사비, 소송수행경비 중 하나를 골라 1인(가구당) 1회, 최대 50만원(실비) 지원",
        target="송파구 안의 주택을 임차한(했던) 사람 중 전세사기피해자법에 따른 전세사기피해자등 또는 주택도시보증공사(HUG) 전세피해확인서 발급자. 조례 시행(2026. 1. 2.) 이전에 결정된 사람도 포함",
        how="선착순(접수순). 송파구청 부동산정보과 방문 또는 정부24(www.gov.kr)에서 '송파구 전세사기피해자등 지원사업' 검색",
        status="접수", opens="2026-02-23",
        statusText="2026. 2. 23.부터 예산 소진 때까지 접수. 예산이 남아 있는지는 확인하지 못했습니다",
        links=[("송파구청 공지", f"{SP}/www/selectBbsNttView.do?key=2024&bbsNo=1&nttNo=19274707")],
        rule={},
        manual="송파구 안의 주택을 임차한(했던) 전세사기피해자등 결정자 또는 HUG 전세피해확인서 발급자만 해당합니다.",
        notes=["제출서류는 신청서식에 있어 확인하지 못했습니다."],
    ),
    dict(
        id="d-sp-intern", src=("송파", 5), name="송파구 청년 행정인턴",
        need="취업 지원", interests=["job"],
        agency="송파구 자치행정과 자치행정팀 (02-2147-2242)",
        benefit="행정 및 복지업무 보조, 시설견학과 팀별 활동. 1개월, 주5일 1일 5시간, 시급 11,779원. 상·하반기 각 50명",
        target="송파구에 거주하는 청년(19~29세). 최근 2년 이내에 근무한 행정인턴은 제외",
        how="모집 공고가 올라오면 구청 누리집에서 확인(신청 방법은 미확인)",
        status="마감",
        statusText="연2회(5월, 11월) 모집. 지금 접수 중인 모집이 없고 2027년 공고는 아직 없습니다",
        links=[("송파구청 청년행정인턴", f"{SP}/www/stuPtjMain.do?key=2824&"),
               ("송파구 일자리사업 안내", f"{SP}/job/contents.do?key=3427&")],
        rule={"district": "송파구", "ageMin": 19, "ageMax": 29},
        notes=["시급과 인원은 2026-01-20에 수정된 일자리사업 표 기준입니다."],
    ),
    dict(
        id="d-sp-broker", src=("송파", 6), name="송파구 1인 청년가구 중개보수 감면",
        need="계약 안전", interests=["house", "rent"],
        agency="송파구 부동산정보과 부동산행정팀 (02-2147-3055~3060)",
        benefit="주택 전월세를 구할 때 참여 중개사무소에서 중개보수의 20%이상을 감면 또는 무료로 지원",
        target="1인 청년가구(19세~39세)인 송파구 거주자와 전입자. 1억원 이하의 주택 전월세 임대차 계약이 대상",
        how="'서울 1인가구' 포털이나 송파구 누리집에 나온 참여업소에서 계약",
        status="기타",
        statusText="기간 표기 없음(안내 페이지 최종 수정 2022-02-15). 지금도 운영하는지는 구청에 확인이 필요합니다",
        links=[("송파구청 안내", f"{SP}/www/contents.do?key=5653&")],
        rule={"district": "송파구", **Y39, "solo": True},
        notes=["송파구로 전입하는 1인 청년가구도 해당합니다.", "참여 중개사무소 명단은 확인하지 않았습니다."],
    ),
    dict(
        id="d-sp-safe", src=("송파", 7), name="송파구 1인가구 전·월세 안심계약 도움서비스",
        need="계약 안전", interests=["house"],
        agency="송파구 부동산정보과 부동산행정팀 (02-2147-3057)",
        benefit="주거안심매니저(공인중개사 자격)가 집 보기 현장 동행, 계약 유의사항 안내, 등기부등본 점검, 전월세 시세 문의를 도와줍니다",
        target="송파구 거주 또는 거주예정 1인가구(독립 예정자 포함). 나이와 소득 조건은 적혀 있지 않습니다",
        how="서울시 1인가구 포털 예약 또는 전화 예약(02-2147-3057). 예약한 시간에 전화 또는 대면 상담",
        status="상시",
        statusText="상시(매주 월/목 13:30 ~ 17:30. 그 밖의 시간은 주거안심매니저와 일정 협의)",
        links=[("송파구청 안내", f"{SP}/www/contents.do?key=5979&")],
        rule={"district": "송파구", "solo": True},
        notes=["송파구에 살 예정인 1인가구도 해당합니다.", "안내 페이지의 최종 수정일은 2023-05-15입니다."],
    ),
    dict(
        id="d-sp-ai", src=("송파", 8), name="송파 AI 면접체험 (AI 역량검사 무료 체험)",
        need="취업 지원", interests=["job"],
        agency="송파구 경제진흥과 청년일자리팀 (02-2147-4933)",
        benefit="공기업, 대기업의 실전 AI 면접과 같은 환경에서 AI 면접 체험과 역량 검사. 무료이고 신청 후 2~3일 이내에 메일로 체험 코드를 발급",
        target="취·창업을 준비하는 송파구 19~39세 청년",
        how="송파구 일자리 누리집의 프로그램 안내에서 온라인 신청(성명, 연락처, 이메일 주소 입력)",
        status="접수", opens="2026-02-02", deadline="2027-01-28",
        statusText="모집기간 26. 02. 02 ~ 27. 01. 28",
        links=[("프로그램 안내", f"{SP}/job/jobWebProgramView.do?key=5988&programSex=1&nttNo=176&pageIndex=1"),
               ("송파구 청년일자리사업", f"{SP}/www/contents.do?key=6048&")],
        rule={"district": "송파구", **Y39},
        notes=["청년일자리사업 페이지에는 운영기간이 2025년 1월 ~ 12월로 남아 있어, 신청 화면의 모집기간을 기준으로 적었습니다."],
    ),
]


def digits(text: str) -> set:
    """숫자 묶음. 천 단위 쉼표만 지워서 2,156,880과 2156880을 같게 보고, "3,6,9,12월"은 따로 센다."""
    return set(re.findall(r"\d+", re.sub(r"(?<=\d),(?=\d{3}(?!\d))", "", text or "")))


def sections(path: pathlib.Path) -> dict:
    """조사 원문을 제도 번호별 구간으로 나눈다."""
    text = path.read_text(encoding="utf-8")
    parts = re.split(r"(?m)^### (\d+)\. ", text)
    return {int(parts[i]): parts[i + 1] for i in range(1, len(parts), 2)}


def main() -> None:
    if len(sys.argv) < 2:
        sys.exit("조사 원문 폴더 경로가 필요합니다.")
    folder = pathlib.Path(sys.argv[1])
    raw = {gu: sections(folder / f"aside_조사원문_261214_{gu}.md") for gu in ("강남", "서초", "송파")}

    out, bad, seen = [], [], set()
    for d in D:
        gu, no = d["src"]
        if d["id"] in seen:
            sys.exit(f"{d['id']}: id가 겹칩니다")
        seen.add(d["id"])
        source = raw[gu].get(no)
        if source is None:
            sys.exit(f"{d['id']}: 원문에 {gu} {no}번 제도가 없습니다")
        written = " ".join([d["name"], d["agency"], d["benefit"], d["target"], d["how"], d["statusText"],
                            d.get("manual", ""), " ".join(d["notes"])])
        missing = digits(written) - digits(source) - digits(d.get("extra", ""))
        if missing:
            bad.append(f"{d['id']} {d['name']}: 요약에 쓴 숫자가 원문({gu} {no}번)에 없습니다: {sorted(missing)}")
        for key in ("opens", "deadline"):
            if key in d:
                y, m, day = d[key].split("-")
                # 접수 날짜는 원문에 연, 월, 일이 모두 있어야 한다(연도는 두 자리로 적힌 곳도 있다)
                if not ({str(int(m)), m} & digits(source)) or not ({str(int(day)), day} & digits(source)) or not ({y, y[2:]} & digits(source)):
                    bad.append(f"{d['id']}: {key} {d[key]}가 원문에 없습니다")
        item = {
            "id": d["id"], "name": d["name"], "level": "자치구", "need": d["need"], "interests": d["interests"],
            "agency": d["agency"], "benefit": d["benefit"], "target": d["target"], "how": d["how"],
            "status": d["status"], "statusText": d["statusText"],
            "links": [{"label": label, "url": url} for label, url in d["links"]],
            "checkedAt": AT, "rule": d["rule"], "notes": d["notes"],
        }
        for key in ("manual", "opens", "deadline", "replaces"):
            if key in d:
                item[key] = d[key]
        out.append(item)

    if bad:
        for line in bad:
            print("FAIL", line)
        sys.exit(1)
    path = pathlib.Path("src/data/programs-districts.json")
    path.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    by = {}
    for d in D:
        by[d["src"][0]] = by.get(d["src"][0], 0) + 1
    print(len(out), by, "확인한 날", AT)
    print("옛 제도를 대신하는 것:", [(d["id"], d["replaces"]) for d in D if "replaces" in d])


if __name__ == "__main__":
    main()
