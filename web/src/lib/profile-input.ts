import { CONTACT_TYPES, type ContactType } from "@/config/contact";
import { SURVEY_QUESTIONS, isValidSurveyAnswer, type SurveyQuestionKey } from "@/config/survey";
import type { Database } from "@/types/database";

export type Gender = Database["public"]["Enums"]["gender"];

/** 출생연도 선택 목록의 가장 이른 해 (DB는 1900년부터 받는다) */
export const EARLIEST_BIRTH_YEAR = 1950;

/** 만 19세 이상 규칙: 출생연도는 (올해 − 19) 이하여야 한다 (PRD F-05). */
export function latestBirthYear(currentYear: number): number {
  return currentYear - 19;
}

export type ProfileInput = {
  nickname: string;
  gender: Gender;
  birthYear: number;
  muntoNickname: string;
  contactType: ContactType;
  contactValue: string;
  answers: Record<SurveyQuestionKey, string>;
};

export type ProfileField =
  | "nickname"
  | "gender"
  | "birthYear"
  | "muntoNickname"
  | "contactType"
  | "contactValue"
  | `answer_${SurveyQuestionKey}`;

export type ProfileErrors = Partial<Record<ProfileField, string>>;

export type ProfileParseResult =
  | { ok: true; value: ProfileInput }
  | { ok: false; errors: ProfileErrors };

const NICKNAME_PATTERN = /^[가-힣A-Za-z0-9]{2,8}$/;

const CONTACT_ERRORS: Record<ContactType, string> = {
  kakao_openprofile: "https://open.kakao.com/ 으로 시작하는 오픈프로필 링크를 붙여 넣어 주세요",
  instagram: "인스타그램 ID는 영문·숫자·마침표·밑줄로 30자까지예요",
  kakao_id: "카카오톡 ID는 영문·숫자·마침표·밑줄·하이픈으로 2~30자예요",
  phone: "010으로 시작하는 휴대폰 번호를 써 주세요",
};

/**
 * 연락 수단을 종류별 저장 형식으로 바꾼다. 형식에 맞지 않으면 null.
 * DB 제약 조건(contacts_value_format)과 같은 규칙이다.
 */
export function normalizeContactValue(type: ContactType, raw: string): string | null {
  const value = raw.trim();

  switch (type) {
    case "kakao_openprofile": {
      const withScheme = /^https?:\/\//i.test(value)
        ? value.replace(/^https?:\/\//i, "https://")
        : `https://${value}`;
      return /^https:\/\/open\.kakao\.com\/[A-Za-z0-9/_-]+$/.test(withScheme) ? withScheme : null;
    }
    case "instagram": {
      const id = value.replace(/^@/, "");
      return /^[A-Za-z0-9._]{1,30}$/.test(id) ? id : null;
    }
    case "kakao_id":
      return /^[A-Za-z0-9._-]{2,30}$/.test(value) ? value : null;
    case "phone": {
      let digits = value.replace(/[^0-9]/g, "");
      if (digits.startsWith("8210")) digits = `0${digits.slice(2)}`;
      return /^010[0-9]{8}$/.test(digits)
        ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
        : null;
    }
  }
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function isContactType(value: string): value is ContactType {
  return CONTACT_TYPES.some((contact) => contact.type === value);
}

/**
 * 프로필·설문·연락 수단 입력을 검사하고 저장 형식으로 바꾼다.
 * 폼 필드 이름: nickname, gender, birthYear, muntoNickname, contactType, contactValue, answer_{문항 키}
 */
export function parseProfileInput(
  fields: Record<string, unknown>,
  currentYear: number,
): ProfileParseResult {
  const errors: ProfileErrors = {};

  const nickname = text(fields.nickname);
  if (!nickname) errors.nickname = "닉네임을 써 주세요";
  else if (!NICKNAME_PATTERN.test(nickname))
    errors.nickname = "닉네임은 2~8자의 한글·영문·숫자로 써 주세요";

  const genderRaw = text(fields.gender);
  const gender: Gender | null = genderRaw === "male" || genderRaw === "female" ? genderRaw : null;
  if (!gender) errors.gender = "성별을 골라 주세요";

  const birthYearRaw = text(fields.birthYear);
  const birthYear = /^[0-9]{4}$/.test(birthYearRaw) ? Number(birthYearRaw) : Number.NaN;
  if (Number.isNaN(birthYear)) errors.birthYear = "출생연도를 골라 주세요";
  else if (birthYear > latestBirthYear(currentYear))
    errors.birthYear = "만 19세 이상만 참여할 수 있어요";
  else if (birthYear < 1900) errors.birthYear = "출생연도를 다시 확인해 주세요";

  const muntoNickname = text(fields.muntoNickname);
  if (!muntoNickname) errors.muntoNickname = "문토 닉네임을 써 주세요";
  else if (muntoNickname.length > 30) errors.muntoNickname = "문토 닉네임은 30자까지 쓸 수 있어요";

  const answers = {} as Record<SurveyQuestionKey, string>;
  for (const question of SURVEY_QUESTIONS) {
    const option = text(fields[`answer_${question.key}`]);
    if (!isValidSurveyAnswer(question.key, option)) {
      errors[`answer_${question.key}`] = "답을 하나 골라 주세요";
    } else {
      answers[question.key] = option;
    }
  }

  const contactTypeRaw = text(fields.contactType);
  const contactType = isContactType(contactTypeRaw) ? contactTypeRaw : null;
  let contactValue: string | null = null;
  if (!contactType) {
    errors.contactType = "연락 수단 종류를 골라 주세요";
  } else {
    const raw = text(fields.contactValue);
    if (!raw) errors.contactValue = "연락 수단을 써 주세요";
    else {
      contactValue = normalizeContactValue(contactType, raw);
      if (!contactValue) errors.contactValue = CONTACT_ERRORS[contactType];
    }
  }

  if (Object.keys(errors).length > 0 || !gender || !contactType || !contactValue) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    value: { nickname, gender, birthYear, muntoNickname, contactType, contactValue, answers },
  };
}
