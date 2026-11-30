import { describe, expect, it } from "vitest";
import { SURVEY_QUESTIONS } from "@/config/survey";
import { latestBirthYear, normalizeContactValue, parseProfileInput } from "./profile-input";

const CURRENT_YEAR = 2026;

function validFields(): Record<string, string> {
  const fields: Record<string, string> = {
    nickname: "봄날123",
    gender: "female",
    birthYear: "1998",
    muntoNickname: "문토닉네임",
    contactType: "instagram",
    contactValue: "@spring.day_",
  };
  for (const question of SURVEY_QUESTIONS) {
    fields[`answer_${question.key}`] = question.options[0].key;
  }
  return fields;
}

describe("parseProfileInput", () => {
  it("올바른 입력은 저장 형식으로 바꿔 돌려준다", () => {
    const result = parseProfileInput(validFields(), CURRENT_YEAR);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.contactValue).toBe("spring.day_");
    expect(result.value.birthYear).toBe(1998);
    expect(Object.keys(result.value.answers)).toHaveLength(SURVEY_QUESTIONS.length);
  });

  it.each(["가", "123456789", "봄 날", "봄날!", "ㄱㄴ"])("닉네임 %j는 거절한다", (nickname) => {
    const result = parseProfileInput({ ...validFields(), nickname }, CURRENT_YEAR);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.nickname).toBeDefined();
  });

  it("닉네임 앞뒤 공백은 지우고 받는다", () => {
    const result = parseProfileInput({ ...validFields(), nickname: "  Sun01 " }, CURRENT_YEAR);
    expect(result.ok && result.value.nickname).toBe("Sun01");
  });

  it("만 19세 기준: 올해 − 19년생까지 받고 그보다 늦으면 거절한다", () => {
    const limit = latestBirthYear(CURRENT_YEAR);
    expect(limit).toBe(2007);
    expect(parseProfileInput({ ...validFields(), birthYear: "2007" }, CURRENT_YEAR).ok).toBe(true);

    const tooYoung = parseProfileInput({ ...validFields(), birthYear: "2008" }, CURRENT_YEAR);
    expect(tooYoung.ok).toBe(false);
    if (!tooYoung.ok) expect(tooYoung.errors.birthYear).toBe("만 19세 이상만 참여할 수 있어요");
  });

  it("성별·출생연도가 없거나 형식이 틀리면 거절한다", () => {
    const result = parseProfileInput({ ...validFields(), gender: "other", birthYear: "98" }, CURRENT_YEAR);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.gender).toBeDefined();
    expect(result.errors.birthYear).toBeDefined();
  });

  it("설문은 8문항 모두 필수이고, 없는 선택지는 거절한다", () => {
    const fields = validFields();
    delete fields.answer_weekend;
    fields.answer_pet = "hamster";
    const result = parseProfileInput(fields, CURRENT_YEAR);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.answer_weekend).toBeDefined();
    expect(result.errors.answer_pet).toBeDefined();
    expect(result.errors.answer_music).toBeUndefined();
  });

  it("다른 문항의 선택지 키는 받지 않는다", () => {
    const result = parseProfileInput({ ...validFields(), answer_music: "home" }, CURRENT_YEAR);
    expect(result.ok).toBe(false);
  });

  it("문토 닉네임은 필수이고 30자까지다", () => {
    expect(parseProfileInput({ ...validFields(), muntoNickname: " " }, CURRENT_YEAR).ok).toBe(false);
    expect(
      parseProfileInput({ ...validFields(), muntoNickname: "가".repeat(31) }, CURRENT_YEAR).ok,
    ).toBe(false);
  });

  it("연락 수단 종류가 없으면 거절한다", () => {
    const result = parseProfileInput({ ...validFields(), contactType: "email" }, CURRENT_YEAR);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.contactType).toBeDefined();
  });
});

describe("normalizeContactValue", () => {
  it("전화번호는 010-0000-0000 형식으로 맞춘다", () => {
    expect(normalizeContactValue("phone", "01012345678")).toBe("010-1234-5678");
    expect(normalizeContactValue("phone", "010 1234 5678")).toBe("010-1234-5678");
    expect(normalizeContactValue("phone", "+82 10-1234-5678")).toBe("010-1234-5678");
    expect(normalizeContactValue("phone", "02-123-4567")).toBeNull();
  });

  it("오픈프로필은 open.kakao.com 링크만 받는다", () => {
    expect(normalizeContactValue("kakao_openprofile", "https://open.kakao.com/o/sAbC123")).toBe(
      "https://open.kakao.com/o/sAbC123",
    );
    expect(normalizeContactValue("kakao_openprofile", "open.kakao.com/o/sAbC123")).toBe(
      "https://open.kakao.com/o/sAbC123",
    );
    expect(normalizeContactValue("kakao_openprofile", "http://open.kakao.com/me/sun")).toBe(
      "https://open.kakao.com/me/sun",
    );
    expect(normalizeContactValue("kakao_openprofile", "javascript:alert(1)")).toBeNull();
    expect(normalizeContactValue("kakao_openprofile", "https://evil.example/o/x")).toBeNull();
    expect(
      normalizeContactValue("kakao_openprofile", "https://open.kakao.com.evil.example/o/x"),
    ).toBeNull();
  });

  it("인스타그램 ID는 앞의 @를 떼고 받는다", () => {
    expect(normalizeContactValue("instagram", "@sun.day")).toBe("sun.day");
    expect(normalizeContactValue("instagram", "sun day")).toBeNull();
  });

  it("카카오톡 ID는 영문·숫자·마침표·밑줄·하이픈만 받는다", () => {
    expect(normalizeContactValue("kakao_id", "sun-day_01")).toBe("sun-day_01");
    expect(normalizeContactValue("kakao_id", "한글아이디")).toBeNull();
  });
});
