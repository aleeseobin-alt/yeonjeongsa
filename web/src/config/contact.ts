import type { Database } from "@/types/database";

export type ContactType = Database["public"]["Enums"]["contact_type"];

/**
 * 연락 수단 종류 (PRD F-05). 추천하는 순서대로 둔다.
 * 형식 검사는 web/src/lib/profile-input.ts와 DB 제약 조건(contacts_value_format)이 같게 맞춘다.
 */
export const CONTACT_TYPES = [
  {
    type: "kakao_openprofile",
    label: "카카오톡 오픈프로필 링크",
    placeholder: "https://open.kakao.com/o/...",
    inputMode: "url",
  },
  {
    type: "instagram",
    label: "인스타그램 ID",
    placeholder: "인스타그램 ID (@ 없이)",
    inputMode: "text",
  },
  {
    type: "kakao_id",
    label: "카카오톡 ID",
    placeholder: "카카오톡 ID",
    inputMode: "text",
  },
  {
    type: "phone",
    label: "전화번호",
    placeholder: "010-1234-5678",
    inputMode: "tel",
  },
] as const satisfies readonly {
  type: ContactType;
  label: string;
  placeholder: string;
  inputMode: "url" | "text" | "tel";
}[];

export const CONTACT_GUIDE = "개인 번호 대신 오픈프로필이나 인스타그램을 추천해요";
