"use client";

import { useMemo, useState } from "react";

type ProfileResponse = {
  profile_url: string;
  user: {
    username?: string;
    nickname?: string;
    avatar?: string;
    signature?: string;
    verified?: boolean;
    id?: string;
  };
  stats: {
    follower_count?: number;
    following_count?: number;
    likes_count?: number;
    video_count?: number;
    friend_count?: number;
  };
  extra: {
    country: string | null;
    language: string | null;
    created_at: string | null;
    nickname_modified_at: string | null;
    username_modified_at: string | null;
  };
};

export default function Home() {
  const [username, setUsername] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ProfileResponse | null>(null);

  const publicProfileUrl = useMemo(() => {
    const cleaned = username.trim().replace(/^@+/, "");
    if (!cleaned) return null;
    return `https://www.tiktok.com/@${encodeURIComponent(cleaned)}`;
  }, [username]);

  async function onSearch() {
    const cleaned = username.trim().replace(/^@+/, "");
    if (!cleaned) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch(`/api/profile?username=${encodeURIComponent(cleaned)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as any;
      if (!res.ok) {
        throw new Error(json?.message ?? "Failed to fetch profile");
      }
      setResult(json as ProfileResponse);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white font-sans text-zinc-950">
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-16">
        <header className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight">
            Find TikTok Account By Username
          </h1>
          <p className="text-zinc-600">
            ใส่ชื่อผู้ใช้ TikTok เพื่อค้นหาโปรไฟล์
          </p>
        </header>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3">
            <label className="text-sm font-medium text-zinc-700">
              Username
            </label>

            <div className="flex items-stretch overflow-hidden rounded-xl border border-zinc-200 bg-white">
              <div className="flex items-center px-3 text-zinc-500">@</div>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSearch();
                }}
                placeholder="username"
                className="w-full bg-transparent px-3 py-3 text-base outline-none"
                inputMode="text"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
              />
              <button
                className="inline-flex items-center justify-center bg-sky-600 px-6 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-60"
                onClick={onSearch}
                disabled={!publicProfileUrl || loading}
              >
                {loading ? "Searching..." : "Search"}
              </button>
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            {result ? (
              <div className="mt-2 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-4">
                    <div className="h-20 w-20 overflow-hidden rounded-full bg-zinc-100">
                      {result.user.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={result.user.avatar}
                          alt={result.user.nickname ?? result.user.username ?? "avatar"}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <div className="text-xl font-semibold">
                          {result.user.nickname ?? "(no name)"}
                        </div>
                        {result.user.verified ? (
                          <span className="inline-flex h-5 items-center rounded-full bg-sky-100 px-2 text-xs font-medium text-sky-800">
                            verified
                          </span>
                        ) : null}
                      </div>
                      <div className="text-sm text-zinc-500">
                        @{result.user.username ?? username.trim().replace(/^@+/, "")}
                      </div>
                      {result.user.signature ? (
                        <div className="mt-2 text-sm text-zinc-700">
                          {result.user.signature}
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="grid grid-cols-1 gap-2 text-sm">
                      <div className="flex items-center justify-between border-b border-zinc-100 py-2">
                        <div className="text-zinc-500">User ID:</div>
                        <div className="font-medium text-zinc-900">
                          {result.user.id ?? "N/A"}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-b border-zinc-100 py-2">
                        <div className="text-zinc-500">Country:</div>
                        <div className="font-medium text-zinc-900">
                          {result.extra.country ?? "N/A"}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-b border-zinc-100 py-2">
                        <div className="text-zinc-500">Language:</div>
                        <div className="font-medium text-zinc-900">
                          {result.extra.language ?? "N/A"}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-b border-zinc-100 py-2">
                        <div className="text-zinc-500">Account Created:</div>
                        <div className="font-medium text-zinc-900">
                          {result.extra.created_at ?? "N/A"}
                        </div>
                      </div>
                      <div className="flex items-center justify-between border-b border-zinc-100 py-2">
                        <div className="text-zinc-500">Nickname Modified:</div>
                        <div className="font-medium text-zinc-900">
                          {result.extra.nickname_modified_at ?? "N/A"}
                        </div>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <div className="text-zinc-500">Username Modified:</div>
                        <div className="font-medium text-zinc-900">
                          {result.extra.username_modified_at ?? "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center">
                    <div className="text-xl font-semibold">
                      {result.stats.follower_count ?? "-"}
                    </div>
                    <div className="text-xs text-zinc-500">Followers</div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center">
                    <div className="text-xl font-semibold">
                      {result.stats.following_count ?? "-"}
                    </div>
                    <div className="text-xs text-zinc-500">Following</div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center">
                    <div className="text-xl font-semibold">
                      {result.stats.likes_count ?? "-"}
                    </div>
                    <div className="text-xs text-zinc-500">Hearts</div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center">
                    <div className="text-xl font-semibold">
                      {result.stats.video_count ?? "-"}
                    </div>
                    <div className="text-xs text-zinc-500">Videos</div>
                  </div>
                  <div className="rounded-xl border border-zinc-200 bg-white p-4 text-center">
                    <div className="text-xl font-semibold">
                      {result.stats.friend_count ?? "-"}
                    </div>
                    <div className="text-xs text-zinc-500">Friends</div>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </section>
      </main>
    </div>
  );
}
