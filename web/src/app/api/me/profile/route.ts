import { NextResponse } from "next/server";
import { getVerifiedUserId } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * MVP 시연 화면(/mvp.html)이 '나'의 닉네임과 성별을 실제 계정에서 가져갈 때 쓴다.
 * 로그인한 본인 것만, 필요한 두 칸만 돌려준다 (RLS로 본인 행만 읽힌다).
 */
export async function GET() {
  const supabase = await createClient();
  const userId = await getVerifiedUserId(supabase);
  if (!userId) return NextResponse.json({ error: "login_required" }, { status: 401 });

  const { data, error } = await supabase
    .from("profiles")
    .select("nickname, gender")
    .eq("id", userId)
    .maybeSingle();
  if (error) return NextResponse.json({ error: "read_failed" }, { status: 500 });
  if (!data) return NextResponse.json({ error: "profile_required" }, { status: 404 });

  return NextResponse.json(data, { headers: { "Cache-Control": "private, no-store" } });
}
