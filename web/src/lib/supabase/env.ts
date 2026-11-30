/**
 * 브라우저와 서버가 함께 쓰는 Supabase 공개 설정값.
 *
 * NEXT_PUBLIC_ 변수는 빌드할 때 브라우저 코드에 그대로 들어간다.
 * 그래서 여기에는 공개돼도 되는 URL과 publishable 키만 둔다.
 * secret 키는 서버 전용 환경 변수에만 두고, web/src/server/에서만 쓴다.
 */
export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) {
    throw new Error(
      "Supabase 환경 변수가 없어요. 로컬은 web/.env.local, 배포는 Vercel 환경 변수에 " +
        "NEXT_PUBLIC_SUPABASE_URL과 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY를 넣어 주세요.",
    );
  }

  if (publishableKey.startsWith("sb_secret_")) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY에 secret 키가 들어 있어요. " +
        "브라우저에 노출되므로 즉시 publishable 키로 바꾸고, secret 키는 Supabase에서 새로 발급해 주세요.",
    );
  }

  return { url, publishableKey };
}
