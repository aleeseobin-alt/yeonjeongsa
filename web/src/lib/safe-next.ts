/** 로그인·동의 뒤 돌아갈 기본 화면 */
export const DEFAULT_NEXT_PATH = "/me";

/** 돌아갈 곳으로 쓰면 안 되는 경로 (로그인 흐름 자체) */
const BLOCKED_PATHS = ["/login", "/auth"];

/**
 * 로그인 후 '원래 가려던 화면'(next)을 안전한 사이트 안 경로로만 받는다.
 *
 * 외부 주소(https://…, //…, /\…)로 보내는 열린 리다이렉트를 막고,
 * 로그인 흐름으로 되돌아가는 경로는 기본 화면으로 바꾼다.
 */
export function safeNextPath(raw: unknown, fallback: string = DEFAULT_NEXT_PATH): string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 512) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;

  let url: URL;
  try {
    url = new URL(raw, "http://local.invalid");
  } catch {
    return fallback;
  }

  // 정규화한 뒤에도 같은 사이트 안의 경로여야 한다 (예: '/.//evil.com'은 '//evil.com'이 된다).
  if (url.origin !== "http://local.invalid" || url.pathname.startsWith("//")) return fallback;

  const blocked = BLOCKED_PATHS.some(
    (path) => url.pathname === path || url.pathname.startsWith(`${path}/`),
  );
  if (blocked) return fallback;

  return `${url.pathname}${url.search}${url.hash}`;
}
