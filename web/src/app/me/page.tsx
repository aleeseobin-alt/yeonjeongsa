import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/auth/actions";
import { CONTACT_TYPES } from "@/config/contact";
import { SURVEY_QUESTIONS } from "@/config/survey";
import { requireUser } from "@/lib/auth";
import { onboardingPath } from "@/lib/onboarding";
import { fetchOnboardingStep } from "@/lib/onboarding-server";

export const metadata: Metadata = { title: "내 정보 · 연정사" };

const GENDER_LABEL = { male: "남성", female: "여성" } as const;

/** 내 정보 (1단계 범위: 저장한 내용 확인·고치기·로그아웃). 지난 회차·동의 내역·탈퇴는 6단계. */
export default function MePage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-6 pt-12 pb-12">
      <h1 className="text-2xl font-bold text-navy">내 정보</h1>
      <Suspense fallback={<MePlaceholder />}>
        <MeSection />
      </Suspense>
    </main>
  );
}

async function MeSection() {
  const { supabase, userId } = await requireUser("/me");
  const step = await fetchOnboardingStep(supabase, userId);
  if (step !== "done") redirect(onboardingPath(step, "/me"));

  const [profile, contact, answers] = await Promise.all([
    supabase.from("profiles").select("nickname, gender, birth_year, munto_nickname").eq("id", userId).single(),
    supabase.from("contacts").select("type, value").eq("user_id", userId).single(),
    supabase.from("survey_answers").select("question_key, option_key").eq("user_id", userId),
  ]);
  if (profile.error || contact.error || answers.error) {
    const code = (profile.error ?? contact.error ?? answers.error)?.code;
    throw new Error(`내 정보를 읽지 못했어요 (${code})`);
  }

  const contactLabel = CONTACT_TYPES.find((c) => c.type === contact.data.type)?.label ?? "연락 수단";
  const answerOf = (questionKey: string) => {
    const optionKey = answers.data.find((row) => row.question_key === questionKey)?.option_key;
    const question = SURVEY_QUESTIONS.find((q) => q.key === questionKey);
    return question?.options.find((option) => option.key === optionKey)?.label ?? "-";
  };

  return (
    <>
      <p className="rounded-2xl bg-brand-soft/40 px-4 py-3 leading-relaxed text-navy">
        참가 준비가 끝났어요. 호스트가 보낸 참여 링크로 회차를 신청하면 돼요.
      </p>

      <Card title="프로필">
        <Row label="서비스 닉네임">{profile.data.nickname}</Row>
        <Row label="성별">{GENDER_LABEL[profile.data.gender]}</Row>
        <Row label="출생연도">{profile.data.birth_year}년</Row>
        <Row label="문토 닉네임">{profile.data.munto_nickname}</Row>
      </Card>

      <Card title="연락 수단" note="서로를 고른 상대에게만, 결과 공개 후 30일 동안 보여요.">
        <Row label={contactLabel}>
          <span className="break-all">{contact.data.value}</span>
        </Row>
      </Card>

      <Card title="취향 설문">
        {SURVEY_QUESTIONS.map((question) => (
          <Row key={question.key} label={question.title}>
            {answerOf(question.key)}
          </Row>
        ))}
      </Card>

      <div className="flex flex-col gap-3">
        <Link
          href="/profile?next=%2Fme"
          className="flex h-14 items-center justify-center rounded-2xl bg-brand text-lg font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
        >
          프로필·설문·연락 수단 고치기
        </Link>
        <form action={signOut}>
          <button
            type="submit"
            className="flex h-14 w-full items-center justify-center rounded-2xl border border-ink/15 bg-white text-lg font-semibold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
          >
            로그아웃
          </button>
        </form>
      </div>

      <p className="text-sm leading-relaxed text-ink/70">
        지난 회차, 동의 내역, 탈퇴는 준비 중이에요.{" "}
        <Link href="/privacy" className="underline underline-offset-4">
          개인정보 처리방침
        </Link>
      </p>
    </>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="font-bold text-navy">{title}</h2>
      <dl className="flex flex-col gap-2">{children}</dl>
      {note && <p className="text-sm leading-relaxed text-ink/70">{note}</p>}
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-ink/70">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function MePlaceholder() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="h-14 animate-pulse rounded-2xl bg-brand-soft/40" />
      <div className="h-40 animate-pulse rounded-2xl bg-white" />
      <div className="h-24 animate-pulse rounded-2xl bg-white" />
    </div>
  );
}
