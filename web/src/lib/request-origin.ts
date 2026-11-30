import "server-only";
import { headers } from "next/headers";

/**
 * 지금 요청이 들어온 사이트 주소 (예: http://localhost:3000, https://yeonjeongsa.vercel.app).
 * 카카오 로그인 뒤 돌아올 주소를 만들 때 쓴다.
 * 이 값이 조작돼도 Supabase가 허용 목록(Redirect URLs)에 없는 주소로는 보내지 않는다.
 */
export async function getRequestOrigin(): Promise<string> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  if (!host) throw new Error("요청 주소를 알 수 없어요");

  const forwardedProto = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const protocol = forwardedProto ?? (isLocal ? "http" : "https");
  return `${protocol}://${host}`;
}
