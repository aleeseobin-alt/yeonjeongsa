import type { Metadata, Viewport } from "next";
// Pretendard 동적 서브셋: 화면에 쓰인 글자 묶음만 내려받는다.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "연정사 戀情社",
  description: "짧은 대화만으로 고르지 않아요. 함께 해 보고 고르는 4:4 로테이션 소개팅",
};

export const viewport: Viewport = {
  themeColor: "#16213e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
