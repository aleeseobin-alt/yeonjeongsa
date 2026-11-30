import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { createClient } from "@/lib/supabase/server";
import { formatSeoulDateTime } from "@/lib/time";

// 0단계 임시 첫 화면: 서비스 소개와 서버 연결 상태.
// 회차 소개·로그인 화면(P-01)은 2단계에서 참여 링크(/j/{참여코드})로 만든다.

const STEPS = [
  { name: "연", label: "탐색", description: "8분 대화를 네 번 나눠요" },
  { name: "정", label: "체험", description: "짝과 20분 활동을 두 번 함께해요" },
  {
    name: "사",
    label: "선택",
    description: "더 알아가고 싶은 사람을 최대 두 명까지 비공개로 골라요",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pt-16 pb-8">
      <section className="flex flex-1 flex-col gap-10">
        <header className="flex flex-col gap-3">
          <p className="text-sm font-semibold text-brand">
            체험형 4:4 로테이션 소개팅
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-navy">
            연정사{" "}
            <span className="text-2xl font-medium text-navy/70">戀情社</span>
          </h1>
          <p className="text-lg leading-relaxed">
            짧은 대화만으로 고르지 않아요. 함께 해 보고 골라요.
          </p>
        </header>

        <ol className="flex flex-col gap-3">
          {STEPS.map((step) => (
            <li
              key={step.name}
              className="flex items-start gap-4 rounded-2xl bg-white p-4 shadow-sm"
            >
              <span
                aria-hidden
                className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-navy text-xl font-bold text-white"
              >
                {step.name}
              </span>
              <div className="flex flex-col gap-1">
                <p className="font-semibold text-navy">
                  {step.name}·{step.label}
                </p>
                <p className="leading-relaxed">{step.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Link
        href="/me"
        className="mt-10 flex h-14 items-center justify-center rounded-2xl bg-brand text-lg font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
      >
        참가 준비 시작하기
      </Link>
      <a
        href="/mvp.html"
        className="mt-3 flex h-14 items-center justify-center rounded-2xl border border-ink/15 bg-white text-lg font-semibold text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
      >
        현장 진행 체험하기 (시연)
      </a>

      <footer className="pt-8">
        <Suspense
          fallback={<StatusLine tone="muted">서버 연결을 확인하고 있어요</StatusLine>}
        >
          <ServerStatus />
        </Suspense>
      </footer>
    </main>
  );
}

/** 개발용 Supabase의 server_time()을 불러 연결 상태를 보여 준다. 요청마다 새로 확인한다. */
async function ServerStatus() {
  // 쿠키를 읽는 순간부터는 요청 시점에만 실행된다 (Cache Components).
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("server_time");

  if (error) {
    console.error("Supabase 연결 확인 실패:", error.message);
    return <StatusLine tone="error">서버에 연결하지 못했어요</StatusLine>;
  }

  return (
    <StatusLine tone="ok">
      서버 연결됨 · 서버 시각 {formatSeoulDateTime(new Date(data))} (한국 시간)
    </StatusLine>
  );
}

const DOT_COLOR = {
  muted: "bg-ink/30",
  ok: "bg-emerald-500",
  error: "bg-red-500",
} as const;

function StatusLine({
  tone,
  children,
}: {
  tone: keyof typeof DOT_COLOR;
  children: ReactNode;
}) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-ink/70">
      <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT_COLOR[tone]}`} />
      {children}
    </p>
  );
}
