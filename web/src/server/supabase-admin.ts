import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import type { Database } from "@/types/database";

/**
 * secret 키로 만드는 관리자 클라이언트. RLS를 건너뛰므로 서버 코드에서만, 꼭 필요한 곳에만 쓴다.
 * 쓰는 곳: RLS 검증 테스트의 테스트 계정 생성·삭제(1단계), 개발용 시뮬레이터(2단계).
 */
export function createAdminClient() {
  const { url } = getSupabasePublicEnv();
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!secretKey) {
    throw new Error("SUPABASE_SECRET_KEY가 없어요. web/.env.local에 넣어 주세요 (커밋하지 않아요).");
  }
  if (secretKey.startsWith("sb_publishable_")) {
    throw new Error("SUPABASE_SECRET_KEY 자리에 publishable 키가 들어 있어요. secret 키로 바꿔 주세요.");
  }

  return createClient<Database>(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
