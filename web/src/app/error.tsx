"use client";

import Link from "next/link";

/** 화면을 그리다 문제가 생겼을 때 보여 준다. 오류 내용(개인정보가 섞일 수 있음)은 화면에 보이지 않는다. */
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-6 py-16">
      <div className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold text-navy">잠시 문제가 생겼어요</h1>
        <p className="text-lg leading-relaxed">
          잠시 후 다시 시도해 주세요. 계속 안 되면 현장의 호스트에게 알려 주세요.
        </p>
      </div>
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => retry()}
          className="flex h-14 w-full items-center justify-center rounded-2xl bg-brand text-lg font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          다시 시도하기
        </button>
        <Link
          href="/"
          className="flex h-14 w-full items-center justify-center rounded-2xl border border-ink/15 bg-white text-lg font-semibold text-navy"
        >
          처음으로
        </Link>
      </div>
    </main>
  );
}
