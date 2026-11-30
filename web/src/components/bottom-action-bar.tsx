import type { ReactNode } from "react";

/** 주 버튼을 화면 아래(엄지 영역)에 고정한다. 아이폰 홈 표시줄 영역만큼 여백을 둔다. */
export function BottomActionBar({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-surface/95 backdrop-blur">
      <div className="mx-auto w-full max-w-md px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}
