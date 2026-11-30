"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  KAKAO_CALLBACK_PATH,
  KAKAO_OIDC_COOKIE,
  KAKAO_OIDC_COOKIE_MAX_AGE_SECONDS,
  KAKAO_OIDC_COOKIE_PATH,
  buildKakaoAuthorizeUrl,
  createKakaoOidcTransaction,
  serializeTransaction,
} from "@/lib/kakao-oidc";
import { getRequestOrigin } from "@/lib/request-origin";
import { safeNextPath } from "@/lib/safe-next";
import { getKakaoClientId } from "@/server/kakao-oidc";

/**
 * 카카오 로그인을 시작한다 (OpenID Connect, 로그인 확인만 요청).
 * 팝업이 아니라 페이지 이동(리다이렉트) 방식이라 카카오톡·문토 인앱 브라우저에서도 동작한다.
 */
export async function signInWithKakao(formData: FormData) {
  const next = safeNextPath(formData.get("next"));

  let clientId: string;
  try {
    clientId = getKakaoClientId();
  } catch {
    console.error("카카오 로그인 시작 실패: 환경 변수 없음");
    redirect(`/login?error=start&next=${encodeURIComponent(next)}`);
  }

  const origin = await getRequestOrigin();
  const transaction = createKakaoOidcTransaction(next);

  // state·nonce·돌아갈 곳을 10분 동안만 보관한다. 브라우저 스크립트는 읽을 수 없다(httpOnly).
  const cookieStore = await cookies();
  cookieStore.set(KAKAO_OIDC_COOKIE, serializeTransaction(transaction), {
    httpOnly: true,
    secure: origin.startsWith("https://"),
    sameSite: "lax",
    path: KAKAO_OIDC_COOKIE_PATH,
    maxAge: KAKAO_OIDC_COOKIE_MAX_AGE_SECONDS,
  });

  redirect(
    buildKakaoAuthorizeUrl({
      clientId,
      redirectUri: `${origin}${KAKAO_CALLBACK_PATH}`,
      state: transaction.state,
      nonce: transaction.nonce,
    }),
  );
}
