"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { parseYouTubeUrl } from "@/lib/youtube";

type ResolveOk = {
  ok: true;
  data: {
    inputUrl: string;
    normalizedUrl: string;
    videoId: string;
    title: string | null;
    channel: string | null;
    thumbnail: string | null;
    durationSec: number | null;
    durationText: string | null;
  };
};

type ResolveErr = { ok: false; inputUrl: string; error: string };

export default function Home() {
  const [text, setText] = useState("");
  const [items, setItems] = useState<Array<ResolveOk["data"]>>([]);
  const [errors, setErrors] = useState<Array<ResolveErr>>([]);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });

  const urls = useMemo(() => {
    return text
      .split(/\r?\n/g)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
  }, [text]);

  const invalidCount = useMemo(() => {
    return urls.filter((u) => !parseYouTubeUrl(u)).length;
  }, [urls]);

  async function onPreview() {
    setItems([]);
    setErrors([]);

    if (urls.length === 0) {
      setErrors([{ ok: false, inputUrl: "", error: "Masukkan minimal 1 link." }]);
      return;
    }

    setLoading(true);
    setProgress({ done: 0, total: urls.length });

    try {
      const collected: Array<ResolveOk["data"]> = [];
      const errs: Array<ResolveErr> = [];

      for (let i = 0; i < urls.length; i++) {
        const u = urls[i]!;
        const res = await fetch("/api/resolve", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ urls: [u] }),
        });

        if (res.status === 429) {
          errs.push({
            ok: false,
            inputUrl: u,
            error: "Rate limit tercapai. Tunggu sebentar lalu coba lagi.",
          });
          break;
        }

        const json = await res.json().catch(() => null);
        const r = json?.results?.[0] as ResolveOk | ResolveErr | undefined;
        if (!r) {
          errs.push({ ok: false, inputUrl: u, error: "Respons tidak valid." });
        } else if (r.ok) {
          collected.push(r.data);
        } else {
          errs.push(r);
        }

        setProgress({ done: i + 1, total: urls.length });
      }

      setItems(collected);
      setErrors(errs);
    } finally {
      setLoading(false);
    }
  }

  const percent =
    progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-4 py-10 sm:px-6">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">YT Link Manager</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Preview + validasi link YouTube, simpan riwayat, dan buka di YouTube (tanpa
            mengunduh konten).
          </p>
        </div>
        <nav className="flex items-center gap-2">
          <Link className="btn" href="/history">
            Riwayat
          </Link>
          <a
            className="btn"
            href="https://www.youtube.com/"
            target="_blank"
            rel="noreferrer"
          >
            YouTube
          </a>
        </nav>
      </header>

      <section className="mt-8 card p-4 sm:p-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">Batch link (maks 20)</h2>
            <span className="text-xs text-zinc-600 dark:text-zinc-400">
              {urls.length} link • {invalidCount} invalid
            </span>
          </div>

          <textarea
            className="input min-h-36 resize-y font-mono"
            placeholder={[
              "Tempelkan 1+ link YouTube (1 link per baris), contoh:",
              "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
              "https://youtu.be/dQw4w9WgXcQ",
            ].join("\n")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs text-zinc-600 dark:text-zinc-400">
              Durasi hanya tampil jika Anda mengisi <span className="badge">YOUTUBE_API_KEY</span>.
            </div>
            <button className="btn btn-primary" disabled={loading} onClick={onPreview}>
              {loading ? "Memproses..." : "Preview"}
            </button>
          </div>

          {loading ? (
            <div className="mt-2">
              <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                <span>
                  Progres: {progress.done}/{progress.total}
                </span>
                <span>{percent}%</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-zinc-100 dark:bg-zinc-900">
                <div
                  className="h-2 rounded-full bg-zinc-900 dark:bg-zinc-50"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {errors.length ? (
        <section className="mt-6 card p-4 sm:p-6">
          <h2 className="text-sm font-semibold">Error</h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-700 dark:text-zinc-200">
            {errors.map((e, idx) => (
              <li key={idx} className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900/40">
                <div className="text-xs text-zinc-500">{e.inputUrl || "(input kosong)"}</div>
                <div className="mt-1">{e.error}</div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {items.length ? (
        <section className="mt-6">
          <h2 className="text-sm font-semibold">Hasil</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            {items.map((v) => (
              <article key={v.videoId} className="card overflow-hidden">
                <div className="relative aspect-video w-full bg-zinc-100 dark:bg-zinc-900">
                  {v.thumbnail ? (
                    <Image
                      src={v.thumbnail}
                      alt={v.title ?? "Thumbnail"}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  ) : null}
                </div>

                <div className="p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="badge">YouTube</span>
                    {v.durationText ? <span className="badge">{v.durationText}</span> : null}
                  </div>

                  <h3 className="mt-3 line-clamp-2 text-sm font-semibold">
                    {v.title ?? "Tanpa judul"}
                  </h3>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                    {v.channel ?? "Channel tidak diketahui"}
                  </p>

                  <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                    <a
                      className="btn btn-primary"
                      href={v.normalizedUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Buka di YouTube
                    </a>
                    <button
                      className="btn"
                      onClick={() => navigator.clipboard.writeText(v.normalizedUrl)}
                    >
                      Copy link
                    </button>
                  </div>

                  <p className="mt-3 text-xs text-zinc-500">
                    ID: <span className="font-mono">{v.videoId}</span>
                  </p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <footer className="mt-10 text-xs text-zinc-600 dark:text-zinc-400">
        Catatan: Aplikasi ini tidak menyediakan fitur download/konversi konten YouTube. Gunakan
        fitur resmi YouTube untuk pemutaran/offline sesuai Terms of Service.
      </footer>
    </div>
  );
}
