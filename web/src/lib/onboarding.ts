import { CONSENTS } from "@/config/consents";
import { SURVEY_QUESTIONS, isValidSurveyAnswer } from "@/config/survey";

/**
 * 로그인 뒤 거쳐야 하는 순서 (PRD F-02~F-05): 필수 동의 → 프로필·설문·연락 수단 → 원래 가려던 화면
 */
export type OnboardingStep = "consent" | "profile" | "done";

export type OnboardingFacts = {
  consents: readonly { type: string; version: string }[];
  hasProfile: boolean;
  hasContact: boolean;
  answers: readonly { question_key: string; option_key: string }[];
};

/** 필수 동의 3가지를 모두 '현재 버전'으로 했는지. 버전이 바뀌면 다시 동의해야 한다 (PRD F-04). */
export function hasCurrentConsents(consents: OnboardingFacts["consents"]): boolean {
  return CONSENTS.every((consent) =>
    consents.some((row) => row.type === consent.type && row.version === consent.version),
  );
}

/** 설문 8문항에 모두 올바른 답이 있는지 */
export function isSurveyComplete(answers: OnboardingFacts["answers"]): boolean {
  return SURVEY_QUESTIONS.every((question) =>
    answers.some(
      (row) => row.question_key === question.key && isValidSurveyAnswer(question.key, row.option_key),
    ),
  );
}

export function decideOnboardingStep(facts: OnboardingFacts): OnboardingStep {
  if (!hasCurrentConsents(facts.consents)) return "consent";
  if (!facts.hasProfile || !facts.hasContact || !isSurveyComplete(facts.answers)) return "profile";
  return "done";
}

/** 다음 단계 화면 주소. 원래 가려던 곳(next)은 끝까지 넘겨 준다. */
export function onboardingPath(step: OnboardingStep, next: string): string {
  if (step === "consent") return `/consent?next=${encodeURIComponent(next)}`;
  if (step === "profile") return `/profile?next=${encodeURIComponent(next)}`;
  return next;
}
