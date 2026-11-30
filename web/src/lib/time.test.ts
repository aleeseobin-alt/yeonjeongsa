import { describe, expect, it } from "vitest";
import { currentSeoulYear, formatSeoulDateTime } from "./time";

describe("currentSeoulYear", () => {
  it("UTC로는 아직 12월 31일이어도 한국이 1월 1일이면 새해로 본다", () => {
    expect(currentSeoulYear(new Date("2026-12-31T15:30:00Z"))).toBe(2027);
  });

  it("한국 시간 12월 31일 밤에는 아직 그해다", () => {
    expect(currentSeoulYear(new Date("2026-12-31T14:59:59Z"))).toBe(2026);
  });
});

describe("formatSeoulDateTime", () => {
  it("UTC 시각을 한국 시간(UTC+9)으로 바꿔 보여 준다", () => {
    expect(formatSeoulDateTime(new Date("2026-11-30T03:05:09Z"))).toBe(
      "2026-11-30 12:05:09",
    );
  });

  it("한국 시간 자정은 24시가 아니라 00시로 보여 주고 날짜를 넘긴다", () => {
    expect(formatSeoulDateTime(new Date("2026-11-30T15:00:00Z"))).toBe(
      "2026-12-01 00:00:00",
    );
  });

  it("Supabase가 돌려주는 시각 문자열(마이크로초, +00:00)도 처리한다", () => {
    expect(
      formatSeoulDateTime(new Date("2026-11-30T01:46:22.123456+00:00")),
    ).toBe("2026-11-30 10:46:22");
  });

  it("잘못된 시각이면 RangeError를 낸다", () => {
    expect(() => formatSeoulDateTime(new Date("시각 아님"))).toThrow(RangeError);
  });
});
