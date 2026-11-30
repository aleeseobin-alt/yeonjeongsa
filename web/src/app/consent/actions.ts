"use server";

import { redirect } from "next/navigation";
import { CONSENTS } from "@/config/consents";
import { requireUser, signOutIfAccountMissing } from "@/lib/auth";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";
import { safeNextPath } from "@/lib/safe-next";

/** 필수 동의 3가지를 현재 문서 버전으로 저장하고 다음 단계로 보낸다. 동의 시각은 DB가 정한다. */
export async function agreeToConsents(formData: FormData): Promise<{ error: string } | undefined> {
  const next = safeNextPath(formData.get("next"));
  const agreed = new Set(formData.getAll("consent").map(String));
  if (!CONSENTS.every((consent) => agreed.has(consent.type))) {
    return { error: "세 가지 모두 동의해야 참여할 수 있어요." };
  }

  const { supabase, userId } = await requireUser(`/consent?next=${encodeURIComponent(next)}`);
  const { error } = await supabase
    .from("consents")
    .insert(CONSENTS.map((consent) => ({ user_id: userId, type: consent.type, version: consent.version })));

  if (error) {
    console.error("동의 저장 실패:", error.code);
    await signOutIfAccountMissing(supabase, error, next);
    return { error: "동의를 저장하지 못했어요. 잠시 후 다시 시도해 주세요." };
  }

  const step = await fetchOnboardingStep(supabase, userId);
  redirect(onboardingPath(step, next));
}
