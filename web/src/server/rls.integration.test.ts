import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CONSENTS } from "@/config/consents";
import { SURVEY_QUESTIONS } from "@/config/survey";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { currentSeoulYear } from "@/lib/time";
import type { Database } from "@/types/database";
import { createAdminClient } from "./supabase-admin";

/**
 * RLS 검증 (1단계 완료 기준, PRD 9장)
 * 테스트 계정 두 개(A, B)가 서로의 프로필·연락 수단·설문·동의를 직접 조회·수정해 보고 모두 막히는지 확인한다.
 * 브라우저에 들어가는 publishable 키로 Data API를 직접 부르므로, 공격자가 할 수 있는 요청과 같다.
 *
 * 실행: npm run test:rls (web/.env.local에 SUPABASE_SECRET_KEY 필요)
 * 개발용 Supabase에 이메일 테스트 계정을 만들었다가 끝나면 지운다 (PRD F-20의 개발용 테스트 계정 예외).
 * 테스트 값은 모두 가짜다.
 */

type Client = SupabaseClient<Database>;
type TestUser = { id: string; client: Client };

const { url, publishableKey } = getSupabasePublicEnv();
const admin = createAdminClient();
const runId = crypto.randomUUID().slice(0, 8);
const anon = newClient();
let a: TestUser;
let b: TestUser;

function newClient(): Client {
  return createClient<Database>(url, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function createTestUser(label: string): Promise<TestUser> {
  const email = `rls-${label}-${runId}@yeonjeongsa.test`;
  const password = `${crypto.randomUUID()}Aa1!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error || !created.data.user) {
    throw new Error(`테스트 계정을 만들지 못했어요: ${created.error?.message}`);
  }
  const client = newClient();
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error) throw new Error(`테스트 계정으로 로그인하지 못했어요: ${signedIn.error.message}`);
  return { id: created.data.user.id, client };
}

function answersFor(optionIndex: number): Record<string, string> {
  return Object.fromEntries(
    SURVEY_QUESTIONS.map((q) => [q.key, q.options[optionIndex % q.options.length].key]),
  );
}

function profileArgs(overrides: Partial<Database["public"]["Functions"]["save_my_profile"]["Args"]> = {}) {
  return {
    p_nickname: "테스트",
    p_gender: "female" as const,
    p_birth_year: 1995,
    p_munto_nickname: "문토테스트",
    p_contact_type: "instagram" as const,
    p_contact_value: "rls_test",
    p_answers: answersFor(0),
    ...overrides,
  };
}

async function onboard(user: TestUser, args: ReturnType<typeof profileArgs>) {
  const consents = await user.client
    .from("consents")
    .insert(CONSENTS.map((c) => ({ user_id: user.id, type: c.type, version: c.version })));
  if (consents.error) throw new Error(`동의 저장 실패: ${consents.error.message}`);
  const saved = await user.client.rpc("save_my_profile", args);
  if (saved.error) throw new Error(`프로필 저장 실패: ${saved.error.message}`);
}

beforeAll(async () => {
  a = await createTestUser("a");
  b = await createTestUser("b");
  await onboard(a, profileArgs({ p_nickname: "테스트에이", p_contact_value: "rls_test_a" }));
  await onboard(
    b,
    profileArgs({
      p_nickname: "테스트비",
      p_gender: "male",
      p_contact_value: "rls_test_b",
      p_answers: answersFor(1),
    }),
  );
});

afterAll(async () => {
  // 계정을 지우면 프로필·연락 수단·설문·동의도 함께 지워진다 (on delete cascade).
  for (const user of [a, b]) {
    if (user) await admin.auth.admin.deleteUser(user.id);
  }
});

const OWNER_COLUMN = {
  profiles: "id",
  contacts: "user_id",
  survey_answers: "user_id",
  consents: "user_id",
} as const;
const TABLES = Object.keys(OWNER_COLUMN) as (keyof typeof OWNER_COLUMN)[];

async function ownerIds(client: Client, table: keyof typeof OWNER_COLUMN, filterId?: string) {
  const column = OWNER_COLUMN[table];
  // 표 이름을 바꿔 가며 같은 검사를 하므로, 이 함수에서만 표별 타입 검사를 끈다.
  const query = (client as unknown as SupabaseClient).from(table).select(column);
  const { data, error } = filterId ? await query.eq(column, filterId) : await query;
  const rows = (data ?? []) as Record<string, string>[];
  return { error, ids: rows.map((row) => row[column]) };
}

describe("본인 데이터는 읽고 고칠 수 있다 (검사 자체가 제대로 도는지 확인)", () => {
  it("A는 자기 프로필·연락 수단·설문 8개·동의 3개를 읽는다", async () => {
    const counts = await Promise.all(TABLES.map(async (table) => (await ownerIds(a.client, table, a.id)).ids.length));
    expect(counts).toEqual([1, 1, SURVEY_QUESTIONS.length, CONSENTS.length]);
  });

  it("A는 자기 닉네임을 고칠 수 있다", async () => {
    const { data, error } = await a.client
      .from("profiles")
      .update({ nickname: "테스트에이2" })
      .eq("id", a.id)
      .select("nickname");
    expect(error).toBeNull();
    expect(data).toEqual([{ nickname: "테스트에이2" }]);
  });
});

describe("다른 사람의 데이터는 직접 조회해도 보이지 않는다", () => {
  it.each(TABLES)("%s: A가 B의 행을 지정해 조회하면 0개", async (table) => {
    const { error, ids } = await ownerIds(a.client, table, b.id);
    expect(error).toBeNull();
    expect(ids).toEqual([]);
  });

  it.each(TABLES)("%s: A가 조건 없이 전체를 조회해도 자기 행만 나온다", async (table) => {
    const { error, ids } = await ownerIds(a.client, table);
    expect(error).toBeNull();
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids)).toEqual(new Set([a.id]));
  });
});

describe("다른 사람의 데이터는 고치거나 지울 수 없다", () => {
  it("A가 B의 닉네임을 바꾸려 하면 바뀐 행이 0개이고, B의 값은 그대로다", async () => {
    const attempt = await a.client.from("profiles").update({ nickname: "바꿈" }).eq("id", b.id).select("id");
    expect(attempt.data ?? []).toEqual([]);
    const own = await b.client.from("profiles").select("nickname").eq("id", b.id).single();
    expect(own.data?.nickname).toBe("테스트비");
  });

  it("A가 B의 연락 수단을 바꾸려 하면 바뀐 행이 0개이고, B의 값은 그대로다", async () => {
    const attempt = await a.client.from("contacts").update({ value: "changed" }).eq("user_id", b.id).select("user_id");
    expect(attempt.data ?? []).toEqual([]);
    const own = await b.client.from("contacts").select("value").eq("user_id", b.id).single();
    expect(own.data?.value).toBe("rls_test_b");
  });

  it("A가 B의 설문 답을 지우려 하면 지워진 행이 0개이고, B의 답은 8개 그대로다", async () => {
    const attempt = await a.client.from("survey_answers").delete().eq("user_id", b.id).select("user_id");
    expect(attempt.data ?? []).toEqual([]);
    expect((await ownerIds(b.client, "survey_answers", b.id)).ids).toHaveLength(SURVEY_QUESTIONS.length);
  });

  it("A가 B의 연락 수단을 지우려 하면 지워진 행이 0개다", async () => {
    const attempt = await a.client.from("contacts").delete().eq("user_id", b.id).select("user_id");
    expect(attempt.data ?? []).toEqual([]);
    expect((await ownerIds(b.client, "contacts", b.id)).ids).toHaveLength(1);
  });

  it("A가 B 이름으로 동의·설문을 만들 수 없다", async () => {
    const consent = await a.client.from("consents").insert({ user_id: b.id, type: "privacy", version: "2026-11-30" });
    expect(consent.error?.code).toBe("42501");
    const answer = await a.client
      .from("survey_answers")
      .insert({ user_id: b.id, question_key: "extra", option_key: "extra" });
    expect(answer.error).not.toBeNull();
  });
});

describe("스스로 권한을 올릴 수 없다", () => {
  it("A는 자기 역할(role)을 운영자로 바꿀 수 없다", async () => {
    const { error } = await a.client.from("profiles").update({ role: "operator" }).eq("id", a.id);
    expect(error?.code).toBe("42501");
  });

  it("A는 자기 참가 제한(is_restricted)을 바꿀 수 없다", async () => {
    const { error } = await a.client.from("profiles").update({ is_restricted: true }).eq("id", a.id);
    expect(error?.code).toBe("42501");
  });

  it("동의 시각은 서버가 정하고, 사용자가 지정할 수 없다", async () => {
    const { error } = await a.client.from("consents").insert({
      user_id: a.id,
      type: "privacy",
      version: "2026-11-30",
      agreed_at: "2000-01-01T00:00:00Z",
    });
    expect(error?.code).toBe("42501");
  });
});

describe("로그인하지 않으면 아무것도 볼 수 없다", () => {
  it.each(TABLES)("%s: 로그인 없이 조회하면 막힌다", async (table) => {
    const { error, ids } = await ownerIds(anon, table);
    expect(error !== null || ids.length === 0).toBe(true);
  });

  it("로그인 없이 저장 함수를 부를 수 없다", async () => {
    const { error } = await anon.rpc("save_my_profile", profileArgs());
    expect(error).not.toBeNull();
  });
});

describe("DB가 잘못된 값을 한 번 더 막는다", () => {
  it("만 19세 미만 출생연도는 거절한다", async () => {
    const { error } = await a.client.rpc("save_my_profile", profileArgs({ p_birth_year: currentSeoulYear() - 18 }));
    expect(error?.message).toContain("birth_year_under_19");
  });

  it("닉네임 형식이 틀리면 거절한다", async () => {
    const { error } = await a.client.rpc("save_my_profile", profileArgs({ p_nickname: "가" }));
    expect(error?.message).toContain("profiles_nickname_format");
  });

  it("오픈프로필 자리에 다른 주소는 넣을 수 없다", async () => {
    const { error } = await a.client.rpc(
      "save_my_profile",
      profileArgs({ p_contact_type: "kakao_openprofile", p_contact_value: "javascript:alert(1)" }),
    );
    expect(error?.message).toContain("contacts_value_format");
  });

  it("저장 중 하나라도 실패하면 아무것도 바뀌지 않는다 (한 트랜잭션)", async () => {
    const before = await a.client.from("profiles").select("nickname").eq("id", a.id).single();
    const { error } = await a.client.rpc(
      "save_my_profile",
      profileArgs({ p_nickname: "새닉네임", p_contact_type: "phone", p_contact_value: "not-a-phone" }),
    );
    expect(error).not.toBeNull();
    const after = await a.client.from("profiles").select("nickname").eq("id", a.id).single();
    expect(after.data?.nickname).toBe(before.data?.nickname);
  });
});
