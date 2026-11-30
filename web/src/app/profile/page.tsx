import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";
import { safeNextPath } from "@/lib/safe-next";
import { firstValue } from "@/lib/search-params";
import { currentSeoulYear } from "@/lib/time";
import { ProfileForm, type ProfileFormValues } from "./profile-form";

export const metadata: Metadata = { title: "프로필 · 연정사" };

export default function ProfilePage({ searchParams }: PageProps<"/profile">) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-6 pt-12">
      <Suspense fallback={<ProfilePlaceholder />}>
        <ProfileSection searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProfileSection({ searchParams }: { searchParams: PageProps<"/profile">["searchParams"] }) {
  const next = safeNextPath(firstValue((await searchParams).next));
  const { supabase, userId } = await requireUser(`/profile?next=${encodeURIComponent(next)}`);

  // 동의가 먼저다 (PRD F-02: 로그인 → 필수 동의 → 프로필·설문·연락 수단).
  const step = await fetchOnboardingStep(supabase, userId);
  if (step === "consent") redirect(onboardingPath("consent", next));

  const [profile, contact, answers] = await Promise.all([
    supabase.from("profiles").select("nickname, gender, birth_year, munto_nickname").eq("id", userId).maybeSingle(),
    supabase.from("contacts").select("type, value").eq("user_id", userId).maybeSingle(),
    supabase.from("survey_answers").select("question_key, option_key").eq("user_id", userId),
  ]);
  if (profile.error || contact.error || answers.error) {
    const code = (profile.error ?? contact.error ?? answers.error)?.code;
    throw new Error(`프로필을 읽지 못했어요 (${code})`);
  }

  // 재참여자는 기존 값이 채워진 상태로 확인한다 (PRD F-05).
  const isReturning = profile.data !== null;
  const initial: ProfileFormValues = {
    nickname: profile.data?.nickname ?? "",
    gender: profile.data?.gender ?? "",
    birthYear: profile.data ? String(profile.data.birth_year) : "",
    muntoNickname: profile.data?.munto_nickname ?? "",
    contactType: contact.data?.type ?? "",
    contactValue: contact.data?.value ?? "",
    answers: Object.fromEntries(answers.data.map((row) => [row.question_key, row.option_key])),
  };

  return (
    <>
      <header className="flex flex-col gap-2">
        <p className="text-sm font-semibold text-brand">
          {step === "done" ? "내 정보 고치기" : "참가 준비 2/2"}
        </p>
        <h1 className="text-2xl font-bold text-navy">
          {isReturning ? "지난번 내용을 확인해 주세요" : "프로필을 만들어요"}
        </h1>
        <p className="leading-relaxed">
          {isReturning
            ? "그대로 두거나 고친 뒤 저장해요."
            : "이름표, 대화 카드, 매칭 결과에 쓰여요. 사진은 받지 않아요."}
        </p>
      </header>
      <ProfileForm initial={initial} currentYear={currentSeoulYear()} next={next} isReturning={isReturning} />
    </>
  );
}

function ProfilePlaceholder() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-navy/15" />
      <div className="h-12 animate-pulse rounded-xl bg-white" />
      <div className="h-12 animate-pulse rounded-xl bg-white" />
      <div className="h-12 animate-pulse rounded-xl bg-white" />
      <div className="h-40 animate-pulse rounded-xl bg-white" />
    </div>
  );
}
