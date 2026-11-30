"use server";

import { redirect } from "next/navigation";
import { requireUser, signOutIfAccountMissing } from "@/lib/auth";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";
import { parseProfileInput, type ProfileErrors } from "@/lib/profile-input";
import { safeNextPath } from "@/lib/safe-next";
import { currentSeoulYear } from "@/lib/time";

export type SaveProfileResult = { errors: ProfileErrors; message: string };

/** 프로필·설문·연락 수단을 검사한 뒤 DB 함수 하나(한 트랜잭션)로 저장하고 다음 화면으로 보낸다. */
export async function saveProfile(formData: FormData): Promise<SaveProfileResult | undefined> {
  const next = safeNextPath(formData.get("next"));
  const { supabase, userId } = await requireUser(`/profile?next=${encodeURIComponent(next)}`);

  const parsed = parseProfileInput(Object.fromEntries(formData), currentSeoulYear());
  if (!parsed.ok) return { errors: parsed.errors, message: "입력을 다시 확인해 주세요." };

  const input = parsed.value;
  const { error } = await supabase.rpc("save_my_profile", {
    p_nickname: input.nickname,
    p_gender: input.gender,
    p_birth_year: input.birthYear,
    p_munto_nickname: input.muntoNickname,
    p_contact_type: input.contactType,
    p_contact_value: input.contactValue,
    p_answers: input.answers,
  });

  if (error) {
    // 오류 세부 내용(details)에는 입력값이 섞일 수 있어 코드만 남긴다.
    console.error("프로필 저장 실패:", error.code);
    await signOutIfAccountMissing(supabase, error, next);
    return {
      errors: errorsFromDatabase(error.message),
      message: "저장하지 못했어요. 입력을 확인하고 다시 시도해 주세요.",
    };
  }

  const step = await fetchOnboardingStep(supabase, userId);
  redirect(onboardingPath(step, next));
}

/** DB가 거절한 이유(제약 조건 이름)를 입력 칸 오류로 바꾼다. */
function errorsFromDatabase(message: string): ProfileErrors {
  if (message.includes("birth_year_under_19")) return { birthYear: "만 19세 이상만 참여할 수 있어요" };
  if (message.includes("profiles_nickname_format"))
    return { nickname: "닉네임은 2~8자의 한글·영문·숫자로 써 주세요" };
  if (message.includes("contacts_value_format"))
    return { contactValue: "연락 수단 형식을 다시 확인해 주세요" };
  return {};
}
