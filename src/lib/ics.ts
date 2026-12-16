import type { AgendaItem } from "./agenda";

/**
 * 챙길 일을 캘린더 파일(.ics, RFC 5545)로 만든다.
 * 서버 알림이 생기기 전까지, 사용자의 캘린더 앱이 날짜에 맞춰 알려 주게 하는 방법이다.
 * 내려받은 뒤에는 일정이 바뀌어도 따라 바뀌지 않는다. 그래서 설명에 "공고로 확인"을 적는다.
 */

const LABEL: Record<AgendaItem["kind"], string> = {
  now: "신청 마감",
  soon: "신청 시작",
  announced: "공고 예정",
  cycle: "지난해 기준 예상",
};

const escape = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** 한 줄이 75바이트를 넘지 않게 접는다(한글은 3바이트). 이어지는 줄은 빈칸 하나로 시작한다. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

const compact = (d: string) => d.replace(/-/g, "");
const dayAfter = (d: string) =>
  new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)) + 1)).toISOString().slice(0, 10);

/** stamp는 만든 시각(UTC, YYYYMMDDTHHMMSSZ). 같은 입력이면 같은 파일이 나오게 밖에서 받는다. */
export function agendaToIcs(items: AgendaItem[], stamp: string): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//youth-policy-curator//agenda//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const item of items) {
    const p = item.match.program;
    const description = [
      item.line,
      item.prepare.length ? `미리 준비할 것: ${item.prepare.join(" / ")}` : "",
      item.kind === "cycle" ? "지난 모집 날짜로 가늠한 시기예요. 실제 일정은 공고로 확인하세요." : "",
      p.links[0]?.url ?? "",
    ].filter(Boolean).join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:${p.id}-${item.kind}-${compact(item.date)}@youth-policy-curator`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(item.date)}`,
      `DTEND;VALUE=DATE:${compact(dayAfter(item.date))}`,
      `SUMMARY:${escape(`[${LABEL[item.kind]}] ${p.name}`)}`,
      `DESCRIPTION:${escape(description)}`,
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(p.name)}`,
      // 마감은 사흘 전에, 그 밖의 일정은 준비할 시간이 있도록 두 주 전에 알린다
      `TRIGGER:${item.kind === "now" ? "-P3D" : "-P14D"}`,
      "END:VALARM",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
