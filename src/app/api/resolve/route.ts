import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";
import { metadataCache, type ResolvedVideo } from "@/lib/metadataCache";
import { rateLimitOrThrow } from "@/lib/rateLimit";
import {
  formatDuration,
  parseIso8601DurationToSeconds,
  parseYouTubeUrl,
} from "@/lib/youtube";

export const runtime = "nodejs";

const BodySchema = z.object({
  urls: z.array(z.string()).min(1).max(20),
});

type OEmbedResponse = {
  title: string;
  author_name: string;
  author_url: string;
  thumbnail_url: string;
};

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";

  try {
    rateLimitOrThrow({ ip, limit: 30, windowMs: 5 * 60 * 1000 });

    const json = await req.json().catch(() => null);
    const parsed = BodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Body tidak valid. Gunakan { urls: string[] } (maks 20)." },
        { status: 400 },
      );
    }

    const results: Array<
      | { ok: true; data: ResolvedVideo & { durationText: string | null } }
      | { ok: false; inputUrl: string; error: string }
    > = [];

    for (const raw of parsed.data.urls) {
      const inputUrl = raw.trim();
      const yt = parseYouTubeUrl(inputUrl);
      if (!yt) {
        results.push({ ok: false, inputUrl, error: "URL YouTube tidak valid." });
        continue;
      }

      const cached = metadataCache.get(yt.videoId);
      if (cached) {
        results.push({
          ok: true,
          data: { ...cached, inputUrl, durationText: formatDuration(cached.durationSec) },
        });
        continue;
      }

      const resolved = await resolveOne(yt.normalizedUrl, yt.videoId, inputUrl);
      if (!resolved.ok) {
        results.push({ ok: false, inputUrl, error: resolved.error });
        continue;
      }

      metadataCache.set(yt.videoId, resolved.data);
      results.push({
        ok: true,
        data: { ...resolved.data, durationText: formatDuration(resolved.data.durationSec) },
      });

      // simpan riwayat best-effort (jangan gagal keseluruhan request)
      void saveHistory(ip, resolved.data).catch(() => {});
    }

    return NextResponse.json({ results });
  } catch (e: any) {
    if (e?.message === "RATE_LIMITED" || e?.status === 429) {
      return NextResponse.json(
        { error: "Terlalu banyak request. Coba lagi sebentar." },
        {
          status: 429,
          headers: { "Retry-After": String(e.retryAfterSec ?? 30) },
        },
      );
    }
    return NextResponse.json(
      { error: "Terjadi kesalahan internal.", detail: String(e?.message ?? e) },
      { status: 500 },
    );
  }
}

async function resolveOne(
  normalizedUrl: string,
  videoId: string,
  inputUrl: string,
): Promise<{ ok: true; data: ResolvedVideo } | { ok: false; error: string }> {
  // 1) oEmbed (tanpa API key)
  let oembed: OEmbedResponse | null = null;
  try {
    const r = await fetch(
      `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(normalizedUrl)}`,
      { cache: "no-store" },
    );
    if (!r.ok) {
      return { ok: false, error: "Gagal mengambil metadata (oEmbed)." };
    }
    oembed = (await r.json()) as OEmbedResponse;
  } catch {
    return { ok: false, error: "Gagal mengambil metadata (oEmbed)." };
  }

  const resolved: ResolvedVideo = {
    inputUrl,
    normalizedUrl,
    videoId,
    title: oembed?.title ?? null,
    channel: oembed?.author_name ?? null,
    thumbnail: oembed?.thumbnail_url ?? null,
    durationSec: null,
  };

  // 2) Opsional: YouTube Data API untuk durasi (butuh key)
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (apiKey) {
    try {
      const r = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(
          videoId,
        )}&key=${encodeURIComponent(apiKey)}`,
        { cache: "no-store" },
      );
      if (r.ok) {
        const json = (await r.json()) as any;
        const item = json?.items?.[0];
        const iso = item?.contentDetails?.duration as string | undefined;
        const durationSec = iso ? parseIso8601DurationToSeconds(iso) : null;
        resolved.durationSec = durationSec;
        resolved.title = (item?.snippet?.title as string | undefined) ?? resolved.title;
        resolved.channel =
          (item?.snippet?.channelTitle as string | undefined) ?? resolved.channel;
        // thumbnail dari API sering lebih konsisten
        resolved.thumbnail =
          (item?.snippet?.thumbnails?.high?.url as string | undefined) ??
          resolved.thumbnail;
      }
    } catch {
      // best-effort: abaikan jika gagal
    }
  }

  return { ok: true, data: resolved };
}

async function saveHistory(ip: string, v: ResolvedVideo) {
  const db = getDb();
  await db.linkEvent.create({
    data: {
      ip,
      inputUrl: v.inputUrl,
      videoId: v.videoId,
      title: v.title ?? undefined,
      channel: v.channel ?? undefined,
      durationSec: v.durationSec ?? undefined,
      thumbnail: v.thumbnail ?? undefined,
    },
  });
}

