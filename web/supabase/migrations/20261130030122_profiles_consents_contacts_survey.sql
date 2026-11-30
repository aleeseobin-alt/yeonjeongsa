-- 1단계: 프로필·동의·연락 수단·설문 (PRD F-03~F-05)
--
-- 공개 범위 (PRD 9장)
--   네 표 모두 본인 행만 읽고 쓴다. 다른 사람의 값이 필요한 처리(공통점 카드, 매칭 상대 연락 수단 등)는
--   이후 단계에서 필요한 열만 돌려주는 서버 함수로 만든다.
--   로그인하지 않은 사용자(anon)에게는 어떤 권한도 주지 않는다.
--
-- 권한 설계
--   RLS(행 보안)로 '어느 행'을, 열 단위 권한으로 '어느 칸'을 막는다.
--   역할(role)과 참가 제한(is_restricted)은 본인도 바꿀 수 없다. 운영자가 DB에서 지정한다 (PRD 4장).

-- ---------------------------------------------------------------------------
-- 종류 값
-- ---------------------------------------------------------------------------

create type public.app_role as enum ('participant', 'host', 'operator');
create type public.gender as enum ('male', 'female');
-- web/src/config/contact.ts와 같게 유지한다.
create type public.contact_type as enum ('kakao_openprofile', 'instagram', 'kakao_id', 'phone');
-- web/src/config/consents.ts와 같게 유지한다.
create type public.consent_type as enum ('privacy', 'contact_sharing', 'age_19');

-- ---------------------------------------------------------------------------
-- 공통 트리거 함수
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

-- 만 19세 이상만 가입할 수 있다: 출생연도가 (올해 − 19)보다 크면 거절한다 (PRD F-05). 올해는 한국 시간 기준.
create or replace function public.check_profile_birth_year()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.birth_year > extract(year from (pg_catalog.now() at time zone 'Asia/Seoul'))::integer - 19 then
    raise exception using errcode = '23514', message = 'birth_year_under_19';
  end if;
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon;
revoke execute on function public.check_profile_birth_year() from public, anon;

-- ---------------------------------------------------------------------------
-- 프로필
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- 서비스 닉네임: 2~8자, 한글·영문·숫자 (이름표에 쓰인다)
  nickname text not null
    constraint profiles_nickname_format check (nickname ~ '^[가-힣A-Za-z0-9]{2,8}$'),
  gender public.gender not null,
  birth_year smallint not null
    constraint profiles_birth_year_range check (birth_year between 1900 and 2100),
  -- 문토 닉네임: 호스트가 문토 신청자 명단과 대조할 때만 쓴다
  munto_nickname text not null
    constraint profiles_munto_nickname_format check (
      char_length(munto_nickname) between 1 and 30 and munto_nickname = btrim(munto_nickname)
    ),
  role public.app_role not null default 'participant',
  is_restricted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is '프로필. 본인만 읽고 쓴다. 역할과 참가 제한은 운영자만 바꾼다.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger profiles_check_birth_year
  before insert or update of birth_year on public.profiles
  for each row execute function public.check_profile_birth_year();

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id, nickname, gender, birth_year, munto_nickname) on table public.profiles to authenticated;
grant update (nickname, gender, birth_year, munto_nickname) on table public.profiles to authenticated;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 동의 내역 (지우거나 고치지 않고 쌓기만 한다)
-- ---------------------------------------------------------------------------

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  type public.consent_type not null,
  -- 동의 문서 버전 (web/src/config/consents.ts의 version, 예: 2026-11-30)
  version text not null
    constraint consents_version_format check (version ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  agreed_at timestamptz not null default now()
);

comment on table public.consents is '동의 내역. 본인만 읽고 추가한다. 동의 시각은 서버가 정한다.';

create index consents_user_type_idx on public.consents (user_id, type, agreed_at desc);

alter table public.consents enable row level security;

revoke all on table public.consents from anon, authenticated;
grant select on table public.consents to authenticated;
grant insert (user_id, type, version) on table public.consents to authenticated;

create policy "consents_select_own" on public.consents
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "consents_insert_own" on public.consents
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 연락 수단 (1인 1개)
-- 다른 사람에게는 상호 매칭 상대에게만, 공개 후 30일 동안 서버 함수로 보여 준다 (5단계).
-- ---------------------------------------------------------------------------

create table public.contacts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  type public.contact_type not null,
  value text not null,
  updated_at timestamptz not null default now(),
  -- 종류별 형식 (web/src/lib/profile-input.ts의 검사와 같게 유지한다).
  -- 오픈프로필은 open.kakao.com 주소만 받아, 나중에 링크로 보여 줄 때 다른 주소가 섞이지 않게 한다.
  constraint contacts_value_format check (
    case type
      when 'kakao_openprofile' then value ~ '^https://open\.kakao\.com/[A-Za-z0-9/_-]+$'
      when 'instagram' then value ~ '^[A-Za-z0-9._]{1,30}$'
      when 'kakao_id' then value ~ '^[A-Za-z0-9._-]{2,30}$'
      when 'phone' then value ~ '^010-[0-9]{4}-[0-9]{4}$'
    end
  )
);

comment on table public.contacts is '연락 수단. 본인만 읽고 쓴다.';

create trigger contacts_set_updated_at
  before update on public.contacts
  for each row execute function public.set_updated_at();

alter table public.contacts enable row level security;

revoke all on table public.contacts from anon, authenticated;
grant select, delete on table public.contacts to authenticated;
grant insert (user_id, type, value) on table public.contacts to authenticated;
grant update (type, value) on table public.contacts to authenticated;

create policy "contacts_select_own" on public.contacts
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "contacts_insert_own" on public.contacts
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "contacts_update_own" on public.contacts
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "contacts_delete_own" on public.contacts
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 설문 답 (사람 단위로 저장하고 재참여 때 다시 쓴다)
-- 문항·선택지 목록은 web/src/config/survey.ts(PRD 부록 A)가 기준이다.
-- ---------------------------------------------------------------------------

create table public.survey_answers (
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_key text not null
    constraint survey_answers_question_key_format check (question_key ~ '^[a-z_]{1,30}$'),
  option_key text not null
    constraint survey_answers_option_key_format check (option_key ~ '^[a-z_]{1,30}$'),
  updated_at timestamptz not null default now(),
  primary key (user_id, question_key)
);

comment on table public.survey_answers is '취향 설문 답. 본인만 읽고 쓴다.';

create trigger survey_answers_set_updated_at
  before update on public.survey_answers
  for each row execute function public.set_updated_at();

alter table public.survey_answers enable row level security;

revoke all on table public.survey_answers from anon, authenticated;
grant select, delete on table public.survey_answers to authenticated;
grant insert (user_id, question_key, option_key) on table public.survey_answers to authenticated;
grant update (option_key) on table public.survey_answers to authenticated;

create policy "survey_answers_select_own" on public.survey_answers
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "survey_answers_insert_own" on public.survey_answers
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "survey_answers_update_own" on public.survey_answers
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "survey_answers_delete_own" on public.survey_answers
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 저장 함수: 프로필·연락 수단·설문을 한 번에 저장한다.
-- 하나라도 실패하면 전부 취소된다 (일부만 저장된 상태가 생기지 않는다).
-- security invoker라서 호출한 사용자의 권한(RLS, 열 단위 권한)이 그대로 적용된다.
-- 입력 형식은 서버(web/src/lib/profile-input.ts)가 먼저 검사하고, 표의 제약 조건이 한 번 더 막는다.
-- ---------------------------------------------------------------------------

create or replace function public.save_my_profile(
  p_nickname text,
  p_gender public.gender,
  p_birth_year smallint,
  p_munto_nickname text,
  p_contact_type public.contact_type,
  p_contact_value text,
  p_answers jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'not_authenticated';
  end if;

  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception using errcode = '22023', message = 'answers_must_be_object';
  end if;

  insert into public.profiles (id, nickname, gender, birth_year, munto_nickname)
  values (v_user_id, p_nickname, p_gender, p_birth_year, p_munto_nickname)
  on conflict (id) do update set
    nickname = excluded.nickname,
    gender = excluded.gender,
    birth_year = excluded.birth_year,
    munto_nickname = excluded.munto_nickname;

  insert into public.contacts (user_id, type, value)
  values (v_user_id, p_contact_type, p_contact_value)
  on conflict (user_id) do update set
    type = excluded.type,
    value = excluded.value;

  delete from public.survey_answers
  where user_id = v_user_id
    and question_key <> all (array(select pg_catalog.jsonb_object_keys(p_answers)));

  insert into public.survey_answers (user_id, question_key, option_key)
  select v_user_id, answer.key, answer.value
  from pg_catalog.jsonb_each_text(p_answers) as answer (key, value)
  on conflict (user_id, question_key) do update set
    option_key = excluded.option_key;
end;
$$;

comment on function public.save_my_profile is '본인 프로필·연락 수단·설문을 한 트랜잭션으로 저장한다.';

revoke execute on function public.save_my_profile(text, public.gender, smallint, text, public.contact_type, text, jsonb) from public, anon;
grant execute on function public.save_my_profile(text, public.gender, smallint, text, public.contact_type, text, jsonb) to authenticated;
