import { NextResponse, type NextRequest } from "next/server";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/**
 * 카카오 로그인 뒤 돌아오는 곳 (Supabase가 code를 붙여 보낸다).
 * code를 로그인 세션으로 바꾼 뒤, 동의·프로필을 마쳤는지에 따라 다음 화면으로 보낸다.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNextPath(searchParams.get("next"));
  const code = searchParams.get("code");

  const toLogin = (reason: "cancelled" | "callback") =>
    NextResponse.redirect(
      new URL(`/login?error=${reason}&next=${encodeURIComponent(next)}`, request.url),
    );

  if (!code) {
    // 카카오 동의 화면에서 취소하면 code 없이 error만 돌아온다.
    return toLogin(searchParams.has("error") ? "cancelled" : "callback");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("로그인 code 교환 실패:", error?.code ?? "사용자 없음");
    return toLogin("callback");
  }

  const step = await fetchOnboardingStep(supabase, data.user.id);
  return NextResponse.redirect(new URL(onboardingPath(step, next), request.url));
}
