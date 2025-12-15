import { NextResponse } from "next/server";
import crypto from "crypto";

const AUTHORIZE_URL = "https://www.tiktok.com/v2/auth/authorize/";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const redirectUri = process.env.TIKTOK_REDIRECT_URI;
  const clientKey = process.env.TIKTOK_CLIENT_KEY;

  if (!redirectUri || !clientKey) {
    return NextResponse.json(
      {
        error: "missing_env",
        message: "Missing TIKTOK_REDIRECT_URI or TIKTOK_CLIENT_KEY",
      },
      { status: 500 },
    );
  }

  const scope =
    process.env.TIKTOK_SCOPES ??
    "user.info.basic,user.info.profile,user.info.stats";

  const state = crypto.randomUUID();

  const authorize = new URL(AUTHORIZE_URL);
  authorize.searchParams.set("client_key", clientKey);
  authorize.searchParams.set("redirect_uri", redirectUri);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("scope", scope);
  authorize.searchParams.set("state", state);

  const response = NextResponse.json({ url: authorize.toString() });
  response.cookies.set("tiktok_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: url.protocol === "https:",
    path: "/",
    maxAge: 60 * 10,
  });

  return response;
}
