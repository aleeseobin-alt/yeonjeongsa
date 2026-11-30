import "server-only";

/**
 * 카카오 클라이언트 시크릿을 쓰는 서버 전용 코드.
 * 키 값과 카카오가 준 토큰은 로그나 오류 메시지에 남기지 않는다.
 */

const KAKAO_TOKEN_URL = "https://kauth.kakao.com/oauth/token";

function getKakaoEnv() {
  const clientId = process.env.KAKAO_REST_API_KEY;
  const clientSecret = process.env.KAKAO_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error("카카오 환경 변수(KAKAO_REST_API_KEY, KAKAO_CLIENT_SECRET)가 없어요.");
  }
  return { clientId, clientSecret };
}

/** 카카오 앱의 REST API 키 (로그인 요청 주소의 client_id로 쓰인다) */
export function getKakaoClientId(): string {
  return getKakaoEnv().clientId;
}

export type KakaoTokenResult = { ok: true; idToken: string } | { ok: false; errorCode: string };

/** 인가 코드를 ID 토큰으로 바꾼다. 실패하면 카카오 오류 코드(예: KOE320)만 돌려준다. */
export async function exchangeKakaoCode(code: string, redirectUri: string): Promise<KakaoTokenResult> {
  const { clientId, clientSecret } = getKakaoEnv();

  let response: Response;
  try {
    response = await fetch(KAKAO_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded;charset=utf-8" },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        client_id: clientId,
        redirect_uri: redirectUri,
        code,
        client_secret: clientSecret,
      }),
      cache: "no-store",
    });
  } catch {
    return { ok: false, errorCode: "network" };
  }

  const body = (await response.json().catch(() => null)) as {
    id_token?: unknown;
    error?: unknown;
    error_code?: unknown;
  } | null;

  if (!response.ok || typeof body?.id_token !== "string") {
    const errorCode = typeof body?.error_code === "string" ? body.error_code : String(response.status);
    return { ok: false, errorCode };
  }

  return { ok: true, idToken: body.id_token };
}
