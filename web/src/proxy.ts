import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Next.js 내부 주소(_next: 정적 파일·이미지·개발 모드 화면 갱신 연결)와 이미지·글꼴 파일에는 실행하지 않는다.
    "/((?!_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|woff2)$).*)",
  ],
};
