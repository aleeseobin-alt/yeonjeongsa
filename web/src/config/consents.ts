import type { Database } from "@/types/database";

export type ConsentType = Database["public"]["Enums"]["consent_type"];

/**
 * 필수 동의 3가지 (PRD F-04, 문구 요지는 PRD 12.4).
 *
 * 문서 내용을 바꾸면 version을 그날 날짜로 올린다.
 * 그러면 다음 접속 때 모든 사용자에게 다시 동의를 받는다 (DB에는 동의 종류·버전·시각이 쌓인다).
 */
export const CONSENTS = [
  {
    type: "privacy",
    version: "2026-11-30",
    title: "개인정보 수집·이용에 동의해요",
    description:
      "행사 운영과 자리 배정, 연령 확인, 매칭 결과와 리포트를 위해 닉네임·성별·출생연도·문토 닉네임·취향 설문·연락 수단을 받아요. 항목별 보관 기간은 전문에서 볼 수 있어요.",
    href: "/privacy",
  },
  {
    type: "contact_sharing",
    version: "2026-11-30",
    title: "상호 매칭 시 연락 수단 제공에 동의해요",
    description:
      "최종 선택에서 나와 서로를 고른 참가자에게만, 내가 입력한 연락 수단을 공개 후 30일 동안 보여 줘요.",
    href: "/privacy#contact-sharing",
  },
  {
    type: "age_19",
    version: "2026-11-30",
    title: "만 19세 이상이에요",
    description: "만 19세 이상만 참여할 수 있어요.",
    href: null,
  },
] as const satisfies readonly {
  type: ConsentType;
  version: string;
  title: string;
  description: string;
  href: string | null;
}[];
