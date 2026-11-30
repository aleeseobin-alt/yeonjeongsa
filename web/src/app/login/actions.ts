"use server";

import { redirect } from "next/navigation";
import { getRequestOrigin } from "@/lib/request-origin";
import { safeNextPath } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

/**
 * 카카오 로그인을 시작한다. 팝업이 아니라 페이지 이동(리다이렉트) 방식이라
 * 카카오톡·문토 인앱 브라우저에서도 동작한다.
 */
export async function signInWithKakao(formData: FormData) {
  const next = safeNextPath(formData.get("next"));
  const origin = await getRequestOrigin();
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "kakao",
    options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}` },
  });

  if (error || !data.url) {
    console.error("카카오 로그인 시작 실패:", error?.code ?? "이동할 주소 없음");
    redirect(`/login?error=start&next=${encodeURIComponent(next)}`);
  }

  redirect(data.url);
}
