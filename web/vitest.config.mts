import { defineConfig } from "vitest/config";

// 알고리즘·지표 같은 순수 함수의 단위 테스트용 설정.
// 테스트 파일은 검사할 파일 옆에 *.test.ts로 둔다.
export default defineConfig({
  resolve: {
    // tsconfig.json의 경로 별칭(@/*)을 그대로 쓴다.
    tsconfigPaths: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
