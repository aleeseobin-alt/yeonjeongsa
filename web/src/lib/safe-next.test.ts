import { describe, expect, it } from "vitest";
import { DEFAULT_NEXT_PATH, safeNextPath } from "./safe-next";

describe("safeNextPath", () => {
  it("사이트 안 경로는 그대로 돌려준다", () => {
    expect(safeNextPath("/j/ABC234")).toBe("/j/ABC234");
    expect(safeNextPath("/me?tab=past#top")).toBe("/me?tab=past#top");
  });

  it("값이 없거나 문자열이 아니면 기본 화면으로 보낸다", () => {
    expect(safeNextPath(null)).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath(undefined)).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath(42)).toBe(DEFAULT_NEXT_PATH);
  });

  it.each([
    "https://evil.example/steal",
    "//evil.example",
    "/\\evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "javascript:alert(1)",
    "me",
  ])("외부 주소로 보내는 값 %j는 막는다", (raw) => {
    expect(safeNextPath(raw)).toBe(DEFAULT_NEXT_PATH);
  });

  it("로그인 흐름으로 되돌아가는 경로는 막는다", () => {
    expect(safeNextPath("/login")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("/login?next=/me")).toBe(DEFAULT_NEXT_PATH);
    expect(safeNextPath("/auth/callback?code=x")).toBe(DEFAULT_NEXT_PATH);
  });

  it("로그인으로 시작하지만 다른 경로는 허용한다", () => {
    expect(safeNextPath("/loginhelp")).toBe("/loginhelp");
  });

  it("지나치게 긴 값은 막는다", () => {
    expect(safeNextPath(`/${"a".repeat(600)}`)).toBe(DEFAULT_NEXT_PATH);
  });

  it("기본값을 바꿀 수 있다", () => {
    expect(safeNextPath(null, "/")).toBe("/");
  });
});
