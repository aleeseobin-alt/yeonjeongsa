import { describe, expect, it } from "vitest";
import {
  buildKakaoAuthorizeUrl,
  createKakaoOidcTransaction,
  hashNonce,
  parseTransaction,
  serializeTransaction,
  statesMatch,
} from "./kakao-oidc";

describe("buildKakaoAuthorizeUrl", () => {
  const url = new URL(
    buildKakaoAuthorizeUrl({
      clientId: "test-client-id",
      redirectUri: "https://yeonjeongsa.vercel.app/auth/kakao/callback",
      state: "state-value",
      nonce: "raw-nonce",
    }),
  );

  it("카카오 인가 주소로 보낸다", () => {
    expect(url.origin + url.pathname).toBe("https://kauth.kakao.com/oauth/authorize");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("client_id")).toBe("test-client-id");
    expect(url.searchParams.get("redirect_uri")).toBe("https://yeonjeongsa.vercel.app/auth/kakao/callback");
    expect(url.searchParams.get("state")).toBe("state-value");
  });

  it("로그인 확인(openid)만 요청하고 이메일·닉네임·사진은 요청하지 않는다", () => {
    expect(url.searchParams.get("scope")).toBe("openid");
  });

  it("카카오에는 nonce 원래 값이 아니라 해시를 보낸다", () => {
    expect(url.searchParams.get("nonce")).toBe(hashNonce("raw-nonce"));
    expect(url.searchParams.get("nonce")).not.toBe("raw-nonce");
  });
});

describe("hashNonce", () => {
  it("SHA-256 16진수 해시를 만든다", () => {
    expect(hashNonce("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
});

describe("createKakaoOidcTransaction", () => {
  it("매번 다른 충분히 긴 state와 nonce를 만든다", () => {
    const a = createKakaoOidcTransaction("/me");
    const b = createKakaoOidcTransaction("/me");
    expect(a.state).not.toBe(b.state);
    expect(a.nonce).not.toBe(b.nonce);
    expect(a.state).not.toBe(a.nonce);
    expect(a.state.length).toBeGreaterThanOrEqual(43);
    expect(a.next).toBe("/me");
  });
});

describe("serializeTransaction / parseTransaction", () => {
  it("쿠키에 담았다가 그대로 꺼낸다", () => {
    const transaction = createKakaoOidcTransaction("/j/ABC234");
    expect(parseTransaction(serializeTransaction(transaction))).toEqual(transaction);
  });

  it.each([undefined, "", "not-base64-json", Buffer.from('{"state":"x"}').toString("base64url")])(
    "형식이 깨진 값 %j는 없는 것으로 본다",
    (raw) => {
      expect(parseTransaction(raw)).toBeNull();
    },
  );
});

describe("statesMatch", () => {
  it("같은 값만 통과한다", () => {
    expect(statesMatch("abc123", "abc123")).toBe(true);
    expect(statesMatch("abc123", "abc124")).toBe(false);
    expect(statesMatch("abc123", "abc12")).toBe(false);
    expect(statesMatch("abc123", null)).toBe(false);
  });
});
