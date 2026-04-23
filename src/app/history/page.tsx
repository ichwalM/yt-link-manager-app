import Link from "next/link";
import { getDb } from "@/lib/db";
import { formatDuration } from "@/lib/youtube";

export const runtime = "nodejs";

function toDateKey(d: Date) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export default async function HistoryPage() {
  const db = getDb();
  const rows = await db.linkEvent.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const grouped = new Map<string, typeof rows>();
  for (const r of rows) {
    const key = toDateKey(r.createdAt);
    const arr = grouped.get(key) ?? [];
    arr.push(r);
    grouped.set(key, arr);
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Riwayat</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Riwayat preview link (maks 200 terbaru), dikelompokkan per tanggal.
          </p>
        </div>
        <Link className="btn" href="/">
          Kembali
        </Link>
      </div>

      <div className="mt-8 space-y-6">
        {Array.from(grouped.entries()).map(([dateKey, items]) => (
          <section key={dateKey} className="card p-4 sm:p-6">
            <header className="flex items-baseline justify-between gap-4">
              <h2 className="text-base font-semibold">{dateKey}</h2>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {items.length} item
              </span>
            </header>

            <ul className="mt-4 divide-y divide-zinc-200/70 dark:divide-zinc-800">
              {items.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">
                        {r.title ?? "Tanpa judul"}
                      </p>
                      <p className="mt-1 truncate text-xs text-zinc-600 dark:text-zinc-400">
                        {r.channel ?? "Channel tidak diketahui"}
                        {r.durationSec != null ? ` • ${formatDuration(r.durationSec)}` : ""}
                      </p>
                      <p className="mt-1 truncate text-xs text-zinc-500">
                        {r.inputUrl}
                      </p>
                    </div>

                    <a
                      className="btn"
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(r.videoId)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Buka
                    </a>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        {rows.length === 0 ? (
          <div className="card p-6 text-sm text-zinc-600 dark:text-zinc-400">
            Belum ada riwayat.
          </div>
        ) : null}
      </div>
    </div>
  );
}

