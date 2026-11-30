import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";
import { safeNextPath } from "@/lib/safe-next";
import { firstValue } from "@/lib/search-params";
import { ConsentForm } from "./consent-form";

export const metadata: Metadata = { title: "동의 · 연정사" };

/** P-02 동의: 필수 동의 3가지 (PRD F-04) */
export default function ConsentPage({ searchParams }: PageProps<"/consent">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-6 pt-12">
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-brand">참가 준비 1/2</p>
        <h1 className="text-2xl font-bold text-navy">시작하기 전에 동의가 필요해요</h1>
        <p className="leading-relaxed">세 가지 모두 동의해야 참여할 수 있어요.</p>
      </header>
      <Suspense fallback={<FormPlaceholder />}>
        <ConsentSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ConsentSection({ searchParams }: { searchParams: PageProps<"/consent">["searchParams"] }) {
  const next = safeNextPath(firstValue((await searchParams).next));
  const { supabase, userId } = await requireUser(`/consent?next=${encodeURIComponent(next)}`);

  // 이미 현재 버전으로 동의했으면 다음 단계로 보낸다.
  const step = await fetchOnboardingStep(supabase, userId);
  if (step !== "consent") redirect(onboardingPath(step, next));

  return <ConsentForm next={next} />;
}

function FormPlaceholder() {
  return (
    <div aria-hidden className="flex flex-col gap-3">
      <div className="h-14 animate-pulse rounded-2xl bg-navy/15" />
      <div className="h-28 animate-pulse rounded-2xl bg-white" />
      <div className="h-28 animate-pulse rounded-2xl bg-white" />
      <div className="h-20 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
