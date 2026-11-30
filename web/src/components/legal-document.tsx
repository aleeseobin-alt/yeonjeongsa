import Link from "next/link";
import type { ReactNode } from "react";

/** 처리방침·약관처럼 긴 글을 읽기 좋게 보여 주는 틀 */
export function LegalDocument({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-2xl px-6 pt-12 pb-16">
      <p className="rounded-xl bg-brand-soft/40 px-4 py-3 leading-relaxed text-navy">
        법률 검토 전 초안이에요. 정식 서비스 전에 내용이 바뀔 수 있어요.
      </p>
      <h1 className="mt-6 text-2xl font-bold text-navy">{title}</h1>
      <p className="mt-1 text-sm text-ink/70">초안 작성일 {updatedAt}</p>
      <div className="mt-8 flex flex-col gap-8 leading-relaxed [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-navy [&_li]:ml-5 [&_li]:list-disc [&_section]:flex [&_section]:flex-col [&_section]:gap-3 [&_table]:w-full [&_table]:border-collapse [&_table]:text-sm [&_td]:border [&_td]:border-ink/15 [&_td]:p-2 [&_td]:align-top [&_th]:border [&_th]:border-ink/15 [&_th]:bg-white [&_th]:p-2 [&_th]:text-left">
        {children}
      </div>
      <Link
        href="/"
        className="mt-12 inline-flex min-h-11 items-center text-brand underline underline-offset-4"
      >
        처음으로
      </Link>
    </main>
  );
}
