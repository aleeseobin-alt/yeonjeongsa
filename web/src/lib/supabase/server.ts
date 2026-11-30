import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/**
 * 서버 컴포넌트·서버 액션·라우트 핸들러에서 쓰는 Supabase 클라이언트.
 *
 * 요청한 사용자의 로그인 쿠키로 요청하므로 RLS가 그 사용자 권한으로 적용된다.
 * 요청마다 새로 만든다. 여러 요청이 클라이언트 하나를 함께 쓰면 안 된다.
 */
export async function createClient() {
  const cookieStore = await cookies();
  const { url, publishableKey } = getSupabasePublicEnv();

  return createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없어 여기로 온다.
          // 로그인 세션 갱신은 1단계에서 만들 proxy가 맡으므로 무시해도 된다.
        }
      },
    },
  });
}
