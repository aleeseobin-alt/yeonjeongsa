import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { KakaoLoginButton } from "@/components/kakao-login-button";
import { safeNextPath } from "@/lib/safe-next";
import { firstValue } from "@/lib/search-params";
import { signInWithKakao } from "./actions";

export const metadata: Metadata = { title: "로그인 · 연정사" };

const ERROR_MESSAGES = {
  start: "카카오 로그인을 시작하지 못했어요. 잠시 후 다시 시도해 주세요.",
  callback: "로그인을 마치지 못했어요. 다시 시도해 주세요.",
  cancelled: "카카오 로그인이 취소됐어요. 다시 시도하려면 아래 버튼을 눌러 주세요.",
  expired: "로그인 정보가 바뀌었어요. 다시 로그인해 주세요.",
} as const;

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-16 pb-10">
      <header className="flex flex-1 flex-col gap-3">
        <p className="text-sm font-semibold text-brand">체험형 4:4 로테이션 소개팅</p>
        <h1 className="text-4xl font-bold tracking-tight text-navy">
          연정사 <span className="text-2xl font-medium text-navy/70">戀情社</span>
        </h1>
        <p className="text-lg leading-relaxed">카카오로 로그인하고 참가 준비를 시작해요.</p>
        <ul className="mt-4 flex flex-col gap-2 rounded-2xl bg-white p-4 leading-relaxed shadow-sm">
          <li>카카오에서는 로그인 확인만 받아요.</li>
          <li>카카오 이메일, 닉네임, 프로필 사진은 받지 않아요.</li>
          <li>로그인한 뒤 필수 동의와 프로필 입력을 해요.</li>
        </ul>
      </header>

      <Suspense fallback={<KakaoLoginButton disabled />}>
        <LoginForm searchParams={searchParams} />
      </Suspense>

      <nav className="mt-6 flex justify-center gap-4 text-sm text-ink/70">
        <Link href="/privacy" className="inline-flex min-h-11 items-center underline underline-offset-4">
          개인정보 처리방침
        </Link>
        <Link href="/terms" className="inline-flex min-h-11 items-center underline underline-offset-4">
          이용약관
        </Link>
      </nav>
    </main>
  );
}

async function LoginForm({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const params = await searchParams;
  const next = safeNextPath(firstValue(params.next));
  const errorKey = firstValue(params.error);
  const message = errorKey
    ? (ERROR_MESSAGES[errorKey as keyof typeof ERROR_MESSAGES] ?? ERROR_MESSAGES.callback)
    : null;

  return (
    <form action={signInWithKakao} className="flex flex-col gap-3">
      {message && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 leading-relaxed text-red-800">
          {message}
        </p>
      )}
      <input type="hidden" name="next" value={next} />
      <KakaoLoginButton />
    </form>
  );
}
