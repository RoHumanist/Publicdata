"""첫 화면 사례 카드(src/data/stories.json)가 제도 데이터와 어긋나지 않는지 검사한다.

사용: python -X utf8 scripts/check-stories.py

- 사례가 가리키는 제도가 있어야 한다.
- who는 예시 인물을 그린 말이라 검사하지 않는다. detail(조건)과 gets(받는 것)에 쓴 숫자(금액, 비율,
  나이, 기간)는 그 제도의 내용, 대상, 확인할 것, 판정 규칙에 있어야 한다.
  제도 금액이 바뀌었는데 사례 문구가 옛 숫자로 남으면 여기서 걸린다.
- 사례의 관심사는 그 제도의 관심사에 들어 있어야 한다(programs.json의 제도는 src/lib/interests.ts가 정하므로 건너뛴다).
"""
import json
import re
import sys


def nums(text: str) -> set:
    return set(re.findall(r"\d+(?:\.\d+)?", (text or "").replace(",", "")))


def main() -> None:
    programs = {}
    for path in ("src/data/programs.json", "src/data/programs-gov24.json", "src/data/programs-districts.json"):
        for p in json.load(open(path, encoding="utf-8")):
            programs[p["id"]] = p
    stories = json.load(open("src/data/stories.json", encoding="utf-8"))
    bad = []
    for s in stories:
        p = programs.get(s["program"])
        if not p:
            bad.append(f"{s['program']}: 제도가 없습니다")
            continue
        source = " ".join([p["benefit"], p["target"], p.get("manual", ""), " ".join(p["notes"]), json.dumps(p["rule"])])
        missing = nums(" ".join([s["detail"], s["gets"]])) - nums(source)
        if missing:
            bad.append(f"{s['program']} {p['name']}: 사례에 쓴 숫자가 제도 데이터에 없습니다: {sorted(missing)}")
        if "interests" in p and s["interest"] not in p["interests"]:
            bad.append(f"{s['program']} {p['name']}: 관심사 {s['interest']}가 제도의 관심사에 없습니다")
    for line in bad:
        print("FAIL", line)
    print(f"사례 {len(stories)}개, 어긋난 것 {len(bad)}개")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
