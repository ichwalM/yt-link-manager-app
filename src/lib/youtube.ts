export type YouTubeParseOk = {
  inputUrl: string;
  normalizedUrl: string;
  videoId: string;
};

const YT_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be",
  "www.youtu.be",
]);

export function parseYouTubeUrl(input: string): YouTubeParseOk | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  const hostname = url.hostname.toLowerCase();
  if (!YT_HOSTS.has(hostname)) return null;

  const videoId = extractVideoId(url);
  if (!videoId) return null;

  // Normalisasi agar konsisten.
  const normalizedUrl = `https://www.youtube.com/watch?v=${videoId}`;

  return { inputUrl: trimmed, normalizedUrl, videoId };
}

function extractVideoId(url: URL): string | null {
  const hostname = url.hostname.toLowerCase();

  if (hostname === "youtu.be" || hostname === "www.youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return isValidVideoId(id) ? id : null;
  }

  const path = url.pathname;

  if (path === "/watch") {
    const id = url.searchParams.get("v") ?? "";
    return isValidVideoId(id) ? id : null;
  }

  const shortsMatch = path.match(/^\/shorts\/([^/]+)/);
  if (shortsMatch?.[1] && isValidVideoId(shortsMatch[1])) return shortsMatch[1];

  const embedMatch = path.match(/^\/embed\/([^/]+)/);
  if (embedMatch?.[1] && isValidVideoId(embedMatch[1])) return embedMatch[1];

  return null;
}

function isValidVideoId(id: string | undefined | null): id is string {
  if (!id) return false;
  // Umumnya 11 karakter, alfanumerik + _ -
  return /^[a-zA-Z0-9_-]{8,20}$/.test(id);
}

export function parseIso8601DurationToSeconds(iso: string): number | null {
  // Contoh: PT1H2M3S, PT4M13S, PT55S
  const m = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const h = m[1] ? Number(m[1]) : 0;
  const min = m[2] ? Number(m[2]) : 0;
  const s = m[3] ? Number(m[3]) : 0;
  if ([h, min, s].some((n) => Number.isNaN(n))) return null;
  return h * 3600 + min * 60 + s;
}

export function formatDuration(seconds: number | null | undefined): string | null {
  if (seconds == null) return null;
  const s = Math.max(0, Math.floor(seconds));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hh > 0 ? `${hh}:${pad(mm)}:${pad(ss)}` : `${mm}:${pad(ss)}`;
}

