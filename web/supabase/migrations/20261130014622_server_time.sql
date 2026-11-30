-- 서버 시각 함수 server_time()
--
-- 쓰임
--   0단계: 배포된 화면이 개발용 Supabase에 실제로 연결되는지 확인한다.
--   2단계: 기기 시계와 서버 시각의 차이를 재서 타이머를 보정한다.
--
-- 보안
--   어떤 표도 읽지 않고 현재 시각만 돌려주므로 로그인 전(anon)에도 호출할 수 있게 한다.
--   security invoker(기본값)로 두고, search_path를 비워 다른 스키마의 같은 이름 함수가 끼어들지 못하게 한다.

create or replace function public.server_time()
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select pg_catalog.now();
$$;

comment on function public.server_time() is '서버의 현재 시각. 연결 확인과 타이머 시계 보정용.';

revoke execute on function public.server_time() from public;
grant execute on function public.server_time() to anon, authenticated;
