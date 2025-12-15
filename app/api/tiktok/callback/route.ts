import { NextResponse } from "next/server";

const TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const errorDescription = url.searchParams.get("error_description");

  if (error) {
    return NextResponse.redirect(
      new URL(
        `/?tiktok_error=${encodeURIComponent(error)}&tiktok_error_description=${encodeURIComponent(
          errorDescription ?? "",
        )}`,
        url.origin,
      ),
    );
  }

  if (!code || !state) {
    return NextResponse.redirect(new URL("/?tiktok_error=missing_code", url.origin));
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
  const redirectUri = process.env.TIKTOK_REDIRECT_URI;

  if (!clientKey || !clientSecret || !redirectUri) {
    return NextResponse.redirect(new URL("/?tiktok_error=missing_env", url.origin));
  }

  const expectedState =
    request.headers
      .get("cookie")
      ?.split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith("tiktok_oauth_state="))
      ?.split("=")
      .slice(1)
      .join("=") ?? null;

  if (!expectedState || expectedState !== state) {
    return NextResponse.redirect(new URL("/?tiktok_error=invalid_state", url.origin));
  }

  const form = new URLSearchParams();
  form.set("client_key", clientKey);
  form.set("client_secret", clientSecret);
  form.set("code", code);
  form.set("grant_type", "authorization_code");
  form.set("redirect_uri", redirectUri);

  const tokenRes = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "Cache-Control": "no-cache",
    },
    body: form.toString(),
  });

  const tokenJson = (await tokenRes.json()) as unknown;

  if (!tokenRes.ok) {
    return NextResponse.redirect(
      new URL(
        `/?tiktok_error=token_exchange_failed&tiktok_raw=${encodeURIComponent(
          JSON.stringify(tokenJson),
        )}`,
        url.origin,
      ),
    );
  }

  const accessToken = (tokenJson as { access_token?: string }).access_token;
  if (!accessToken) {
    return NextResponse.redirect(new URL("/?tiktok_error=missing_access_token", url.origin));
  }

  const response = NextResponse.redirect(new URL("/?connected=1", url.origin));

  response.cookies.set("tiktok_access_token", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  response.cookies.delete("tiktok_oauth_state");

  return response;
}
