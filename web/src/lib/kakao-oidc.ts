import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * 카카오 OpenID Connect 로그인에 쓰는 순수 함수 모음 (비밀 값 없음).
 *
 * Supabase의 기본 카카오 OAuth는 이메일(account_email) 권한을 항상 요청해서,
 * 이메일을 받지 않는다는 원칙(PRD F-03)을 지킬 수 없다. 그래서 우리 서버가 카카오에
 * 로그인 확인(openid)만 요청하고, 받은 ID 토큰을 Supabase signInWithIdToken으로 넘긴다.
 */

export const KAKAO_AUTHORIZE_URL = "https://kauth.kakao.com/oauth/authorize";
export const KAKAO_CALLBACK_PATH = "/auth/kakao/callback";

/** 로그인 시작부터 콜백까지 state·nonce·돌아갈 곳을 잠시 보관하는 쿠키 */
export const KAKAO_OIDC_COOKIE = "yjs_kakao_oidc";
export const KAKAO_OIDC_COOKIE_PATH = "/auth/kakao";
export const KAKAO_OIDC_COOKIE_MAX_AGE_SECONDS = 600;

export type KakaoOidcTransaction = {
  /** 위조 요청(CSRF)을 막는 일회용 값. 카카오가 그대로 돌려준다. */
  state: string;
  /** ID 토큰 재사용을 막는 일회용 값. 카카오에는 해시를, Supabase에는 원래 값을 준다. */
  nonce: string;
  /** 로그인 뒤 돌아갈 사이트 안 경로 */
  next: string;
};

function randomToken(): string {
  return randomBytes(32).toString("base64url");
}

export function createKakaoOidcTransaction(next: string): KakaoOidcTransaction {
  return { state: randomToken(), nonce: randomToken(), next };
}

/** Supabase는 ID 토큰의 nonce가 '원래 nonce의 SHA-256 해시(16진수)'와 같은지 비교한다. */
export function hashNonce(nonce: string): string {
  return createHash("sha256").update(nonce, "utf8").digest("hex");
}

export function buildKakaoAuthorizeUrl({
  clientId,
  redirectUri,
  state,
  nonce,
}: {
  clientId: string;
  redirectUri: string;
  state: string;
  nonce: string;
}): string {
  const url = new URL(KAKAO_AUTHORIZE_URL);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  // 로그인 확인만 요청한다. 이메일·닉네임·프로필 사진은 요청하지 않는다.
  url.searchParams.set("scope", "openid");
  url.searchParams.set("state", state);
  url.searchParams.set("nonce", hashNonce(nonce));
  return url.toString();
}

export function serializeTransaction(transaction: KakaoOidcTransaction): string {
  return Buffer.from(JSON.stringify(transaction), "utf8").toString("base64url");
}

export function parseTransaction(raw: string | undefined): KakaoOidcTransaction | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(Buffer.from(raw, "base64url").toString("utf8"));
    if (
      typeof value === "object" &&
      value !== null &&
      "state" in value &&
      "nonce" in value &&
      "next" in value &&
      typeof value.state === "string" &&
      typeof value.nonce === "string" &&
      typeof value.next === "string" &&
      value.state.length > 0 &&
      value.nonce.length > 0
    ) {
      return { state: value.state, nonce: value.nonce, next: value.next };
    }
  } catch {
    // 형식이 깨진 쿠키는 없는 것으로 본다.
  }
  return null;
}

/** 저장해 둔 state와 카카오가 돌려준 state를 비교한다 (길이가 같으면 걸리는 시간이 같은 비교). */
export function statesMatch(expected: string, received: string | null): boolean {
  if (!received) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
