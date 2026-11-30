"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * 이 기기에서만 로그아웃한다 (scope: local).
 * 다른 기기의 로그인은 유지해서, 휴대폰을 바꿔 이어서 진행하는 경우(PRD 8.5)를 막지 않는다.
 */
export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/");
}
