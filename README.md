# 연정사 戀情社

체험형 4:4 로테이션 소개팅을 현장에서 운영하는 모바일 웹앱이다. 참가자는 연(8분 대화 4번) → 정(짝과 20분 활동 2번) → 사(최대 2명 비공개 선택) 순서로 참여하고, 서로 고른 상대의 연락 수단과 익명 리포트를 받는다.

## 폴더

| 경로 | 내용 |
|---|---|
| `web/` | Next.js 웹앱 (화면, 서버 코드, DB 마이그레이션) |
| `docs/PRD.md` | 제품 요구사항 |
| `docs/설계.md` | 시스템 구조, 기술 스택, DB·보안 정책, 알고리즘 |
| `docs/진행기록.md` | 구현 단계별 진행 기록 |
| `docs/발표자료/` | 중간·기말 발표 원본 (참고용, 수정하지 않음) |

## 기술 스택

Next.js (App Router) · TypeScript · Tailwind CSS · Supabase (Postgres, Auth, RLS, Realtime) · Vercel · Vitest

개발 명령어와 작업 규칙은 [CLAUDE.md](CLAUDE.md)에 있다.
