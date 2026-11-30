"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { BottomActionBar } from "@/components/bottom-action-bar";
import { PrimaryButton } from "@/components/primary-button";
import { CONTACT_GUIDE, CONTACT_TYPES, type ContactType } from "@/config/contact";
import { SURVEY_QUESTIONS, type SurveyQuestionKey } from "@/config/survey";
import {
  EARLIEST_BIRTH_YEAR,
  latestBirthYear,
  type Gender,
  type ProfileErrors,
  type ProfileField,
} from "@/lib/profile-input";
import { saveProfile } from "./actions";

export type ProfileFormValues = {
  nickname: string;
  gender: Gender | "";
  birthYear: string;
  muntoNickname: string;
  contactType: ContactType | "";
  contactValue: string;
  answers: Partial<Record<SurveyQuestionKey, string>>;
};

const GENDER_OPTIONS = [
  { value: "female", label: "여성" },
  { value: "male", label: "남성" },
] as const;

const INPUT_CLASS =
  "h-12 w-full rounded-xl border border-ink/20 bg-white px-4 text-base focus:border-brand focus:outline-2 focus:outline-brand/30 aria-invalid:border-red-600";

/** P-03 프로필·설문·연락 수단 (PRD F-05). 처음 입력과 재참여자 확인·수정을 함께 쓴다. */
export function ProfileForm({
  initial,
  currentYear,
  next,
  isReturning,
}: {
  initial: ProfileFormValues;
  currentYear: number;
  next: string;
  isReturning: boolean;
}) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const focusFirstError = useRef(false);

  const latestYear = latestBirthYear(currentYear);
  const years = Array.from({ length: latestYear - EARLIEST_BIRTH_YEAR + 1 }, (_, i) => latestYear - i);
  const selectedContact = CONTACT_TYPES.find((contact) => contact.type === values.contactType);

  // 저장에 실패하면 첫 번째 오류 칸으로 스크롤하고 초점을 옮긴다.
  useEffect(() => {
    if (!focusFirstError.current) return;
    focusFirstError.current = false;
    const firstField = Object.keys(errors)[0];
    if (!firstField) return;
    const container = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstField}"]`);
    container?.scrollIntoView({ behavior: "smooth", block: "center" });
    container?.querySelector<HTMLElement>("input, select")?.focus({ preventScroll: true });
  }, [errors]);

  function clearError(field: ProfileField) {
    setErrors((prev) => {
      if (!(field in prev)) return prev;
      const rest = { ...prev };
      delete rest[field];
      return rest;
    });
  }

  function setField<K extends Exclude<keyof ProfileFormValues, "answers">>(
    key: K,
    value: ProfileFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
    clearError(key);
  }

  function setAnswer(questionKey: SurveyQuestionKey, optionKey: string) {
    setValues((prev) => ({ ...prev, answers: { ...prev.answers, [questionKey]: optionKey } }));
    clearError(`answer_${questionKey}`);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setMessage(null);
    startTransition(async () => {
      const result = await saveProfile(formData);
      if (result) {
        focusFirstError.current = true;
        setErrors(result.errors);
        setMessage(result.message);
      }
    });
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="flex flex-col gap-10 pb-32">
      <input type="hidden" name="next" value={next} />

      <section className="flex flex-col gap-6">
        <h2 className="text-lg font-bold text-navy">기본 정보</h2>

        <TextField
          id="nickname"
          label="서비스 닉네임"
          help="이름표에 쓰여요. 2~8자의 한글·영문·숫자로 써 주세요."
          error={errors.nickname}
        >
          <input
            id="nickname"
            name="nickname"
            value={values.nickname}
            onChange={(e) => setField("nickname", e.target.value)}
            maxLength={8}
            autoComplete="off"
            aria-invalid={Boolean(errors.nickname)}
            aria-describedby="nickname-help nickname-error"
            className={INPUT_CLASS}
          />
        </TextField>

        <ChoiceGroup field="gender" legend="성별" error={errors.gender}>
          {GENDER_OPTIONS.map((option) => (
            <Chip
              key={option.value}
              name="gender"
              value={option.value}
              checked={values.gender === option.value}
              onSelect={() => setField("gender", option.value)}
            >
              {option.label}
            </Chip>
          ))}
        </ChoiceGroup>

        <TextField
          id="birthYear"
          label="출생연도"
          help="만 19세 이상만 참여할 수 있어요. 다른 참가자와 호스트에게는 보이지 않아요."
          error={errors.birthYear}
        >
          <select
            id="birthYear"
            name="birthYear"
            value={values.birthYear}
            onChange={(e) => setField("birthYear", e.target.value)}
            aria-invalid={Boolean(errors.birthYear)}
            aria-describedby="birthYear-help birthYear-error"
            className={INPUT_CLASS}
          >
            <option value="">골라 주세요</option>
            {years.map((year) => (
              <option key={year} value={year}>
                {year}년
              </option>
            ))}
          </select>
        </TextField>

        <TextField
          id="muntoNickname"
          label="문토 닉네임"
          help="호스트가 문토 신청 명단과 확인할 때만 써요."
          error={errors.muntoNickname}
        >
          <input
            id="muntoNickname"
            name="muntoNickname"
            value={values.muntoNickname}
            onChange={(e) => setField("muntoNickname", e.target.value)}
            maxLength={30}
            autoComplete="off"
            aria-invalid={Boolean(errors.muntoNickname)}
            aria-describedby="muntoNickname-help muntoNickname-error"
            className={INPUT_CLASS}
          />
        </TextField>
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold text-navy">취향 설문</h2>
          <p className="leading-relaxed text-ink/80">
            모두 골라 주세요. 상대와 같은 답을 고른 경우에만 대화 카드로 보여요.
          </p>
        </div>
        {SURVEY_QUESTIONS.map((question, index) => (
          <ChoiceGroup
            key={question.key}
            field={`answer_${question.key}`}
            legend={`${index + 1}. ${question.title}`}
            error={errors[`answer_${question.key}`]}
          >
            {question.options.map((option) => (
              <Chip
                key={option.key}
                name={`answer_${question.key}`}
                value={option.key}
                checked={values.answers[question.key] === option.key}
                onSelect={() => setAnswer(question.key, option.key)}
              >
                {option.label}
              </Chip>
            ))}
          </ChoiceGroup>
        ))}
      </section>

      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-bold text-navy">연락 수단</h2>
          <p className="leading-relaxed text-ink/80">
            최종 선택에서 서로를 고른 상대에게만, 결과 공개 후 30일 동안 보여요.
          </p>
        </div>

        <ChoiceGroup
          field="contactType"
          legend="종류"
          error={errors.contactType}
          help={<p className="text-sm text-ink/70">{CONTACT_GUIDE}</p>}
        >
          {CONTACT_TYPES.map((contact) => (
            <Chip
              key={contact.type}
              name="contactType"
              value={contact.type}
              checked={values.contactType === contact.type}
              onSelect={() => setField("contactType", contact.type)}
            >
              {contact.label}
            </Chip>
          ))}
        </ChoiceGroup>

        <TextField
          id="contactValue"
          label={selectedContact ? selectedContact.label : "연락 수단"}
          error={errors.contactValue}
        >
          <input
            id="contactValue"
            name="contactValue"
            value={values.contactValue}
            onChange={(e) => setField("contactValue", e.target.value)}
            placeholder={selectedContact?.placeholder ?? "먼저 종류를 골라 주세요"}
            inputMode={selectedContact?.inputMode ?? "text"}
            maxLength={200}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={Boolean(errors.contactValue)}
            aria-describedby="contactValue-error"
            className={INPUT_CLASS}
          />
        </TextField>
      </section>

      {message && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 leading-relaxed text-red-800">
          {message}
        </p>
      )}

      <BottomActionBar>
        <PrimaryButton pending={pending} pendingLabel="저장하고 있어요…">
          {isReturning ? "이대로 저장하고 계속하기" : "저장하고 계속하기"}
        </PrimaryButton>
      </BottomActionBar>
    </form>
  );
}

function TextField({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div data-field={id} className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold text-navy">
        {label}
      </label>
      {children}
      {help && (
        <p id={`${id}-help`} className="text-sm leading-relaxed text-ink/70">
          {help}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

function ChoiceGroup({
  field,
  legend,
  error,
  help,
  children,
}: {
  field: string;
  legend: string;
  error?: string;
  help?: ReactNode;
  children: ReactNode;
}) {
  return (
    <fieldset
      data-field={field}
      aria-describedby={error ? `${field}-error` : undefined}
      className="flex flex-col gap-2"
    >
      <legend className="mb-2 font-semibold text-navy">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">{children}</div>
      {help}
      {error && (
        <p id={`${field}-error`} className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function Chip({
  name,
  value,
  checked,
  onSelect,
  children,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onSelect}
        className="peer sr-only"
      />
      <span className="flex min-h-12 w-full items-center justify-center rounded-xl border border-ink/15 bg-white px-3 py-2 text-center leading-snug transition-colors peer-checked:border-navy peer-checked:bg-navy peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">
        {children}
      </span>
    </label>
  );
}
