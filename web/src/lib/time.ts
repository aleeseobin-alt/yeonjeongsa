/** 연정사의 모든 시각 표시는 한국 시간 기준이다. */
export const APP_TIME_ZONE = "Asia/Seoul";

const seoulFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

const seoulYearFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: APP_TIME_ZONE,
  year: "numeric",
});

/** 한국 시간 기준 올해 (예: 출생연도 규칙 '올해 − 19'에 쓴다). */
export function currentSeoulYear(date: Date = new Date()): number {
  return Number(seoulYearFormatter.format(date));
}

/**
 * 시각을 한국 시간 `YYYY-MM-DD HH:mm:ss` 형식으로 바꾼다.
 *
 * 서버(Vercel)는 UTC로 동작하므로, 시간대를 지정하지 않으면 9시간 어긋난다.
 * 잘못된 시각(Invalid Date)이면 RangeError를 낸다.
 */
export function formatSeoulDateTime(date: Date): string {
  const parts = Object.fromEntries(
    seoulFormatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}
