/** 주소 검색값(?key=value)은 같은 이름이 여러 번 올 수 있다. 첫 번째 값만 쓴다. */
export function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
