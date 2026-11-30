"use client";

import type { ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

type PrimaryButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** 처리 중일 때 보여 줄 문구 */
  pendingLabel?: string;
  /** 폼 action 대신 직접 제출을 다룰 때 처리 중 상태를 넘긴다 */
  pending?: boolean;
};

/** 화면 아래 엄지 영역에 두는 주 버튼. 높이 56px로 터치 영역 44px 이상을 지킨다 (PRD 13장). */
export function PrimaryButton({
  children,
  pendingLabel,
  pending,
  disabled,
  className = "",
  type = "submit",
  ...rest
}: PrimaryButtonProps) {
  const status = useFormStatus();
  const isPending = pending ?? status.pending;

  return (
    <button
      type={type}
      {...rest}
      disabled={disabled || isPending}
      aria-busy={isPending}
      className={`flex h-14 w-full items-center justify-center rounded-2xl bg-brand px-6 text-lg font-semibold text-white transition-colors hover:bg-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-not-allowed disabled:bg-ink/25 ${className}`}
    >
      {isPending && pendingLabel ? pendingLabel : children}
    </button>
  );
}
