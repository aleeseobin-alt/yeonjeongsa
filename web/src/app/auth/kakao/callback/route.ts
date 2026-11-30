import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import {
  KAKAO_CALLBACK_PATH,
  KAKAO_OIDC_COOKIE,
  KAKAO_OIDC_COOKIE_PATH,
  parseTransaction,
  statesMatch,
} from "@/lib/kakao-oidc";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";
import { getRequestOrigin } from "@/lib/request-origin";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";
import { exchangeKakaoCode } from "@/server/kakao-oidc";

/**
 * 카카오 로그인 뒤 돌아오는 곳.
 * 1) state로 우리가 시작한 로그인인지 확인 → 2) 인가 코드를 ID 토큰으로 교환
 * → 3) Supabase가 ID 토큰(서명·앱 키·nonce)을 검증하고 로그인 세션을 만든다
 * → 4) 동의·프로필을 마쳤는지에 따라 다음 화면으로 보낸다.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const cookieStore = await cookies();
  const transaction = parseTransaction(cookieStore.get(KAKAO_OIDC_COOKIE)?.value);
  // 보관한 값은 한 번만 쓴다.
  cookieStore.delete({ name: KAKAO_OIDC_COOKIE, path: KAKAO_OIDC_COOKIE_PATH });

  const next = safeNextPath(transaction?.next);
  const toLogin = (reason: "cancelled" | "callback") =>
    NextResponse.redirect(
      new URL(`/login?error=${reason}&next=${encodeURIComponent(next)}`, request.url),
    );

  // 카카오 동의 화면에서 취소하면 code 없이 error만 돌아온다.
  if (searchParams.has("error")) return toLogin("cancelled");

  const code = searchParams.get("code");
  if (!transaction || !code || !statesMatch(transaction.state, searchParams.get("state"))) {
    return toLogin("callback");
  }

  const origin = await getRequestOrigin();
  const tokens = await exchangeKakaoCode(code, `${origin}${KAKAO_CALLBACK_PATH}`);
  if (!tokens.ok) {
    console.error("카카오 토큰 발급 실패:", tokens.errorCode);
    return toLogin("callback");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "kakao",
    token: tokens.idToken,
    nonce: transaction.nonce,
  });
  if (error || !data.user) {
    console.error("Supabase 로그인 실패:", error?.code ?? "사용자 없음");
    return toLogin("callback");
  }

  const step = await fetchOnboardingStep(supabase, data.user.id);
  return NextResponse.redirect(new URL(onboardingPath(step, next), request.url));
}
