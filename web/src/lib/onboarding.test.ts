import { describe, expect, it } from "vitest";
import { CONSENTS } from "@/config/consents";
import { SURVEY_QUESTIONS } from "@/config/survey";
import { decideOnboardingStep, hasCurrentConsents, isSurveyComplete, onboardingPath } from "./onboarding";

const currentConsents = CONSENTS.map((c) => ({ type: c.type, version: c.version }));
const fullAnswers = SURVEY_QUESTIONS.map((q) => ({ question_key: q.key, option_key: q.options[0].key }));

describe("hasCurrentConsents", () => {
  it("세 가지 모두 현재 버전이면 통과", () => {
    expect(hasCurrentConsents(currentConsents)).toBe(true);
  });

  it("하나라도 빠지면 다시 동의해야 한다", () => {
    expect(hasCurrentConsents(currentConsents.slice(1))).toBe(false);
  });

  it("예전 버전에만 동의했으면 다시 동의해야 한다", () => {
    const old = currentConsents.map((c) => ({ ...c, version: "2000-01-01" }));
    expect(hasCurrentConsents(old)).toBe(false);
    expect(hasCurrentConsents([...old, ...currentConsents])).toBe(true);
  });
});

describe("isSurveyComplete", () => {
  it("8문항 모두 올바른 답이 있어야 완료", () => {
    expect(isSurveyComplete(fullAnswers)).toBe(true);
    expect(isSurveyComplete(fullAnswers.slice(1))).toBe(false);
  });

  it("목록에 없는 선택지는 답으로 치지 않는다", () => {
    const broken = fullAnswers.map((a) =>
      a.question_key === "pet" ? { ...a, option_key: "hamster" } : a,
    );
    expect(isSurveyComplete(broken)).toBe(false);
  });
});

describe("decideOnboardingStep", () => {
  const done = { consents: currentConsents, hasProfile: true, hasContact: true, answers: fullAnswers };

  it("동의 → 프로필 → 완료 순서로 판단한다", () => {
    expect(decideOnboardingStep({ ...done, consents: [] })).toBe("consent");
    expect(decideOnboardingStep({ ...done, hasProfile: false })).toBe("profile");
    expect(decideOnboardingStep({ ...done, hasContact: false })).toBe("profile");
    expect(decideOnboardingStep({ ...done, answers: [] })).toBe("profile");
    expect(decideOnboardingStep(done)).toBe("done");
  });

  it("동의가 없으면 프로필이 있어도 동의부터 받는다", () => {
    expect(decideOnboardingStep({ ...done, consents: [] })).toBe("consent");
  });
});

describe("onboardingPath", () => {
  it("다음 단계 화면으로 가면서 원래 가려던 곳을 넘긴다", () => {
    expect(onboardingPath("consent", "/j/ABC234")).toBe("/consent?next=%2Fj%2FABC234");
    expect(onboardingPath("profile", "/me")).toBe("/profile?next=%2Fme");
    expect(onboardingPath("done", "/j/ABC234")).toBe("/j/ABC234");
  });
});
