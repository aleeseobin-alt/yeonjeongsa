import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// 두 묶음으로 나눈다.
// - unit: 알고리즘·검사 같은 순수 함수 단위 테스트 (npm test). 네트워크를 쓰지 않는다.
// - rls: 개발용 Supabase에 직접 요청해 보안 규칙을 확인하는 테스트 (npm run test:rls).
export default defineConfig(({ mode }) => ({
  resolve: {
    // tsconfig.json의 경로 별칭(@/*)을 그대로 쓴다.
    tsconfigPaths: true,
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["src/**/*.test.ts"],
          exclude: ["src/**/*.integration.test.ts"],
        },
      },
      {
        extends: true,
        resolve: {
          alias: {
            "server-only": fileURLToPath(new URL("./src/test/server-only-stub.ts", import.meta.url)),
          },
        },
        test: {
          name: "rls",
          environment: "node",
          include: ["src/**/*.integration.test.ts"],
          // web/.env.local의 값(Supabase 주소와 키)을 테스트에 넣는다.
          env: loadEnv(mode, process.cwd(), ""),
          testTimeout: 30_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
}));
