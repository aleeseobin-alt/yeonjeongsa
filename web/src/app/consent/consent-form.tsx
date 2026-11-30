"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { BottomActionBar } from "@/components/bottom-action-bar";
import { PrimaryButton } from "@/components/primary-button";
import { CONSENTS, type ConsentType } from "@/config/consents";
import { agreeToConsents } from "./actions";

type Checked = Record<ConsentType, boolean>;

const NONE_CHECKED: Checked = { privacy: false, contact_sharing: false, age_19: false };

export function ConsentForm({ next }: { next: string }) {
  const [checked, setChecked] = useState<Checked>(NONE_CHECKED);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const allChecked = CONSENTS.every((consent) => checked[consent.type]);

  function setAll(value: boolean) {
    setChecked({ privacy: value, contact_sharing: value, age_19: value });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allChecked) return;
    const formData = new FormData(event.currentTarget);
    setError(null);
    startTransition(async () => {
      const result = await agreeToConsents(formData);
      if (result) setError(result.error);
    });
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 pb-28">
      <input type="hidden" name="next" value={next} />

      <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-navy px-4 py-3 text-white">
        <input
          type="checkbox"
          checked={allChecked}
          onChange={(event) => setAll(event.target.checked)}
          className="size-6 shrink-0 accent-brand-soft"
        />
        <span className="text-lg font-semibold">모두 동의해요</span>
      </label>

      <ul className="flex flex-col gap-3">
        {CONSENTS.map((consent) => (
          <li key={consent.type} className="rounded-2xl bg-white p-4 shadow-sm">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                name="consent"
                value={consent.type}
                checked={checked[consent.type]}
                onChange={(event) =>
                  setChecked((prev) => ({ ...prev, [consent.type]: event.target.checked }))
                }
                className="mt-0.5 size-6 shrink-0 accent-brand"
              />
              <span className="flex flex-col gap-1">
                <span className="font-semibold text-navy">
                  <span className="text-brand">[필수]</span> {consent.title}
                </span>
                <span className="leading-relaxed text-ink/80">{consent.description}</span>
              </span>
            </label>
            {consent.href && (
              <Link
                href={consent.href}
                className="ml-9 inline-flex min-h-11 items-center text-brand underline underline-offset-4"
              >
                전문 보기
              </Link>
            )}
          </li>
        ))}
      </ul>

      <p className="leading-relaxed text-ink/80">
        <Link href="/privacy" className="text-brand underline underline-offset-4">
          개인정보 처리방침
        </Link>
        과{" "}
        <Link href="/terms" className="text-brand underline underline-offset-4">
          이용약관
        </Link>
        전문도 볼 수 있어요.
      </p>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 leading-relaxed text-red-800">
          {error}
        </p>
      )}

      <BottomActionBar>
        <PrimaryButton pending={pending} disabled={!allChecked} pendingLabel="저장하고 있어요…">
          동의하고 계속하기
        </PrimaryButton>
      </BottomActionBar>
    </form>
  );
}
