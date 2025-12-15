import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const url = new URL(request.url);
  const response = NextResponse.json({ ok: true });
  response.cookies.delete("tiktok_access_token");
  response.cookies.delete("tiktok_oauth_state");
  response.headers.set("Cache-Control", "no-store");
  return response;
}
