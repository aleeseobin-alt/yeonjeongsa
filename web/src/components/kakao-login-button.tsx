"use client";

import { useFormStatus } from "react-dom";

/** 카카오 로그인 버튼 (카카오 디자인 가이드 색상: 배경 #FEE500, 글자 검정 85%) */
export function KakaoLoginButton({ disabled = false }: { disabled?: boolean }) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={disabled || pending}
      aria-busy={pending}
      className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] px-6 text-lg font-semibold text-black/85 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:opacity-60"
    >
      <svg aria-hidden viewBox="0 0 24 24" className="size-6 text-black">
        <path
          fill="currentColor"
          d="M12 3C6.48 3 2 6.58 2 11c0 2.84 1.86 5.33 4.66 6.75l-.95 3.48c-.09.34.29.6.58.41l4.17-2.77c.5.06 1.02.09 1.54.09 5.52 0 10-3.58 10-8S17.52 3 12 3z"
        />
      </svg>
      {pending ? "카카오로 이동하고 있어요…" : "카카오로 시작하기"}
    </button>
  );
}
