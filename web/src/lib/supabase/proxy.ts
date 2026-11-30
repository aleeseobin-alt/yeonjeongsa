import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNextPath } from "@/lib/safe-next";
import type { Database } from "@/types/database";
import { getSupabasePublicEnv } from "./env";

/** 로그인해야 들어갈 수 있는 화면. 화면 안에서도 로그인 여부를 다시 확인한다. */
const PROTECTED_PATHS = ["/me", "/consent", "/profile"];

function matchesPath(pathname: string, paths: readonly string[]): boolean {
  return paths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

/**
 * 모든 요청 앞에서 로그인 토큰을 확인·갱신한다 (Supabase 공식 Next.js 가이드의 proxy 코드).
 * 서버 컴포넌트는 쿠키를 쓸 수 없으므로, 만료된 토큰의 갱신은 여기서 맡는다.
 */
export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });
  const { url, publishableKey } = getSupabasePublicEnv();

  // 클라이언트를 전역에 두지 않고 요청마다 새로 만든다.
  const supabase = createServerClient<Database>(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => supabaseResponse.headers.set(key, value));
      },
    },
  });

  // createServerClient와 getClaims() 사이에 다른 코드를 넣지 않는다 (로그인이 풀리는 문제를 막는다).
  // getClaims()는 토큰 서명을 검증하고, 만료가 가까우면 갱신한다.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!isSignedIn && matchesPath(pathname, PROTECTED_PATHS)) {
    const next = encodeURIComponent(`${pathname}${search}`);
    return redirectKeepingSession(request, supabaseResponse, `/login?next=${next}`);
  }

  if (isSignedIn && pathname === "/login") {
    const next = safeNextPath(request.nextUrl.searchParams.get("next"));
    return redirectKeepingSession(request, supabaseResponse, next);
  }

  // 반드시 setAll이 마지막으로 만든 응답을 돌려준다. 그래야 갱신된 토큰이 브라우저에 전달된다.
  return supabaseResponse;
}

/** 다른 화면으로 보낼 때도 갱신된 로그인 쿠키와 캐시 금지 헤더를 그대로 옮긴다. */
function redirectKeepingSession(request: NextRequest, supabaseResponse: NextResponse, target: string) {
  const response = NextResponse.redirect(new URL(target, request.url));
  supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  for (const header of ["cache-control", "expires", "pragma"]) {
    const value = supabaseResponse.headers.get(header);
    if (value) response.headers.set(header, value);
  }
  return response;
}
