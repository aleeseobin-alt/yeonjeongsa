import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { decideOnboardingStep, type OnboardingStep } from "./onboarding";

/**
 * 로그인한 사용자가 동의와 프로필 입력을 어디까지 마쳤는지 DB에서 읽어 판단한다.
 * 본인 행만 읽으므로 RLS를 그대로 거친다.
 */
export async function fetchOnboardingStep(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<OnboardingStep> {
  const [consents, profile, contact, answers] = await Promise.all([
    supabase.from("consents").select("type, version").eq("user_id", userId),
    supabase.from("profiles").select("id").eq("id", userId).maybeSingle(),
    supabase.from("contacts").select("user_id").eq("user_id", userId).maybeSingle(),
    supabase.from("survey_answers").select("question_key, option_key").eq("user_id", userId),
  ]);

  if (consents.error || profile.error || contact.error || answers.error) {
    // 오류 코드만 남긴다. 사용자 입력값은 로그에 남기지 않는다.
    const code = (consents.error ?? profile.error ?? contact.error ?? answers.error)?.code;
    throw new Error(`온보딩 상태를 읽지 못했어요 (${code})`);
  }

  return decideOnboardingStep({
    consents: consents.data,
    hasProfile: profile.data !== null,
    hasContact: contact.data !== null,
    answers: answers.data,
  });
}
