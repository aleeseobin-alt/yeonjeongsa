import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal-document";

export const metadata: Metadata = { title: "이용약관 · 연정사" };

/** 이용약관 초안. 정식 버전은 법률 검토 후 8단계에서 확정한다. */
export default function TermsPage() {
  return (
    <LegalDocument title="이용약관" updatedAt="2026-11-30">
      <section>
        <h2>1. 목적</h2>
        <p>
          이 약관은 연정사(이하 &lsquo;서비스&rsquo;)가 현장 소개팅 행사에서 제공하는 웹앱의 이용
          조건을 정해요.
        </p>
      </section>

      <section>
        <h2>2. 서비스가 하는 일</h2>
        <ul>
          <li>사전 설문, 체크인과 자리 안내, 라운드 진행과 타이머</li>
          <li>대화 후 기록, 함께 할 짝 안내, 비공개 선택과 결과 공개</li>
          <li>서로를 고른 상대와의 연락 수단 교환, 익명 리포트</li>
        </ul>
        <p>참가 신청, 결제, 환불은 문토에서 처리해요. 서비스에는 채팅과 녹음 기능이 없어요.</p>
      </section>

      <section>
        <h2>3. 이용할 수 있는 사람</h2>
        <p>만 19세 이상이고 카카오 계정이 있는 사람이 이용할 수 있어요.</p>
      </section>

      <section>
        <h2>4. 이용자가 지킬 것</h2>
        <ul>
          <li>본인의 정보로 참여해요.</li>
          <li>다른 참가자의 연락 수단이나 정보를 본인 동의 없이 다른 곳에 알리지 않아요.</li>
          <li>다른 참가자를 동의 없이 촬영하거나 녹음하지 않아요.</li>
          <li>현장에서 서로를 존중하고, 불편을 주는 말이나 행동을 하지 않아요.</li>
        </ul>
      </section>

      <section>
        <h2>5. 이용 제한</h2>
        <p>
          다른 참가자에게 불편을 주면 호스트가 현장에서 참여를 멈추게 할 수 있고, 운영자가 이후 참가를
          제한할 수 있어요.
        </p>
      </section>

      <section>
        <h2>6. 선택과 결과 공개</h2>
        <p>
          최종 선택은 제출한 뒤 고칠 수 없어요. 서로를 고른 경우에만 상대의 연락 수단이 공개 후 30일
          동안 보이고, 공개는 되돌릴 수 없어요.
        </p>
      </section>

      <section>
        <h2>7. 문의</h2>
        <p>문의처는 정식 공개 전에 적어요.</p>
      </section>
    </LegalDocument>
  );
}
