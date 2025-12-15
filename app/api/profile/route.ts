import { NextResponse } from "next/server";

function pickFirst<T>(...values: Array<T | undefined | null>): T | undefined {
  for (const v of values) {
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
}

function safeJsonParse<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function extractScriptJson(html: string, id: string): unknown | null {
  const re = new RegExp(`<script[^>]*id=["']${id}["'][^>]*>([\\s\\S]*?)<\\/script>`, "i");
  const m = html.match(re);
  if (!m) return null;
  const raw = m[1].trim();
  return safeJsonParse(raw);
}

function extractSigiState(html: string): unknown | null {
  const re = /<script[^>]*id=["']SIGI_STATE["'][^>]*>([\s\S]*?)<\/script>/i;
  const m = html.match(re);
  if (!m) return null;
  return safeJsonParse(m[1].trim());
}

function findUserFromUniversalData(data: any) {
  const scope =
    data?.__DEFAULT_SCOPE__ ??
    data?.__APP_DATA__ ??
    data?.__INITIAL_STATE__ ??
    data;

  const candidateObjects: any[] = [];
  if (scope && typeof scope === "object") {
    for (const v of Object.values(scope)) candidateObjects.push(v);
  }

  for (const obj of candidateObjects) {
    const userInfo = obj?.userInfo;
    const user = userInfo?.user;
    const stats = userInfo?.stats;
    if (user && typeof user === "object") {
      return { user, stats };
    }

    const userDetail = obj?.userDetail;
    const user2 = userDetail?.userInfo?.user;
    const stats2 = userDetail?.userInfo?.stats;
    if (user2 && typeof user2 === "object") {
      return { user: user2, stats: stats2 };
    }
  }

  return null;
}

function findUserFromSigiState(data: any) {
  const userModule = data?.UserModule;
  const users = userModule?.users;
  const stats = userModule?.stats;
  if (!users || typeof users !== "object") return null;

  const firstUserKey = Object.keys(users)[0];
  if (!firstUserKey) return null;

  return {
    user: users[firstUserKey],
    stats: stats?.[firstUserKey],
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const usernameRaw = url.searchParams.get("username") ?? "";
  const username = usernameRaw.trim().replace(/^@+/, "");

  if (!username) {
    return NextResponse.json(
      { error: "missing_username", message: "Missing username" },
      { status: 400 },
    );
  }

  const profileUrl = `https://www.tiktok.com/@${encodeURIComponent(username)}`;

  let res: Response;
  let html: string;

  const controller = new AbortController();
  const timeoutMs = Number(process.env.TIKTOK_FETCH_TIMEOUT_MS ?? 10000);
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    res = await fetch(profileUrl, {
      method: "GET",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,th;q=0.8",
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    html = await res.text();
  } catch (e) {
    const message = e instanceof Error ? e.message : "fetch_failed";
    const isAbort =
      message.toLowerCase().includes("aborted") ||
      message.toLowerCase().includes("abort") ||
      (e instanceof Error && e.name === "AbortError");

    return NextResponse.json(
      {
        error: isAbort ? "fetch_timeout" : "fetch_failed",
        message: isAbort
          ? `Timed out fetching TikTok profile after ${timeoutMs}ms`
          : "Failed to fetch TikTok profile (network blocked or unreachable)",
      },
      { status: isAbort ? 504 : 502 },
    );
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    return NextResponse.json(
      {
        error: "fetch_failed",
        status: res.status,
        message: "Failed to fetch TikTok profile",
      },
      { status: 502 },
    );
  }

  const universal = extractScriptJson(html, "__UNIVERSAL_DATA_FOR_REHYDRATION__");
  const sigi = extractSigiState(html);

  const fromUniversal = universal ? findUserFromUniversalData(universal) : null;
  const fromSigi = sigi ? findUserFromSigiState(sigi) : null;

  const user = pickFirst(fromUniversal?.user, fromSigi?.user);
  const stats = pickFirst(fromUniversal?.stats, fromSigi?.stats);

  if (!user) {
    return NextResponse.json(
      {
        error: "parse_failed",
        message: "Could not parse profile data (TikTok may have changed page format)",
      },
      { status: 502 },
    );
  }

  const payload = {
    profile_url: profileUrl,
    user: {
      username: pickFirst(user.uniqueId, user.unique_id, user.username, username),
      nickname: pickFirst(user.nickname, user.displayName, user.display_name),
      avatar: pickFirst(user.avatarLarger, user.avatar_large, user.avatarMedium, user.avatarThumb, user.avatar_url),
      signature: pickFirst(user.signature, user.bio, user.bio_description),
      verified: Boolean(pickFirst(user.verified, user.isVerified, user.is_verified)),
      id: pickFirst(user.id, user.uid, user.userId, user.user_id),
    },
    stats: {
      follower_count: pickFirst(stats?.followerCount, stats?.follower_count, stats?.follower),
      following_count: pickFirst(stats?.followingCount, stats?.following_count, stats?.following),
      likes_count: pickFirst(stats?.heartCount, stats?.likes_count, stats?.diggCount),
      video_count: pickFirst(stats?.videoCount, stats?.video_count),
      friend_count: pickFirst(stats?.friendCount, stats?.friend_count),
    },
    extra: {
      country: null,
      language: null,
      created_at: null,
      nickname_modified_at: null,
      username_modified_at: null,
    },
  };

  return NextResponse.json(payload, {
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
