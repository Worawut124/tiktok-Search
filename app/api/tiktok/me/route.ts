import { NextResponse } from "next/server";

const USER_INFO_URL = "https://open-api.tiktok.com/user/info/";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const accessToken =
    request.headers
      .get("cookie")
      ?.split(";")
      .map((v) => v.trim())
      .find((v) => v.startsWith("tiktok_access_token="))
      ?.split("=")
      .slice(1)
      .join("=") ?? null;

  if (!accessToken) {
    return NextResponse.json(
      { error: "not_connected", message: "Missing TikTok access token" },
      { status: 401 },
    );
  }

  const fields =
    process.env.TIKTOK_USER_FIELDS ??
    "open_id,union_id,avatar_url,avatar_url_100,avatar_large_url,display_name,bio_description,profile_deep_link,is_verified,username,follower_count,following_count,likes_count,video_count";

  const res = await fetch(USER_INFO_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      access_token: accessToken,
      fields: fields.split(",").map((f) => f.trim()).filter(Boolean),
    }),
  });

  const json = (await res.json()) as unknown;

  if (!res.ok) {
    return NextResponse.json(
      { error: "tiktok_api_failed", details: json },
      { status: 502 },
    );
  }

  return NextResponse.json(json);
}
