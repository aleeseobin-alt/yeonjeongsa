import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";

/**
 * 로그인 토큰의 서명을 검증해 사용자 ID를 돌려준다. 로그인하지 않았으면 null.
 * getSession()은 쿠키 값을 검증 없이 믿으므로, 권한 판단에는 쓰지 않는다.
 */
export async function getVerifiedUserId(supabase: SupabaseClient<Database>): Promise<string | null> {
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return data.claims.sub;
}

/** Postgres 외래 키 위반: 로그인 토큰은 아직 유효하지만 계정이 지워진 경우(탈퇴·관리자 삭제) 저장할 때 난다. */
const ACCOUNT_MISSING_CODE = "23503";

/**
 * 저장 오류가 '계정이 이미 없음' 때문이면 이 기기를 로그아웃시키고 로그인 화면으로 보낸다.
 * 로그인 토큰은 만료 전까지 서명만으로 유효하게 보이므로, 지워진 계정의 토큰이 남아 있을 수 있다.
 */
export async function signOutIfAccountMissing(
  supabase: SupabaseClient<Database>,
  error: { code?: string } | null,
  returnTo: string,
) {
  if (error?.code !== ACCOUNT_MISSING_CODE) return;
  await supabase.auth.signOut({ scope: "local" });
  redirect(`/login?error=expired&next=${encodeURIComponent(returnTo)}`);
}

/**
 * 로그인한 사용자만 통과시킨다. 아니면 로그인 화면으로 보내고, 로그인 뒤 returnTo로 돌아오게 한다.
 * 화면(서버 컴포넌트)과 서버 액션마다 다시 확인한다. proxy의 확인만 믿지 않는다.
 */
export async function requireUser(returnTo: string) {
  const supabase = await createClient();
  const userId = await getVerifiedUserId(supabase);
  if (!userId) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return { supabase, userId };
}
