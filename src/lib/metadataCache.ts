import { LRUCache } from "lru-cache";

export type ResolvedVideo = {
  inputUrl: string;
  normalizedUrl: string;
  videoId: string;
  title: string | null;
  channel: string | null;
  thumbnail: string | null;
  durationSec: number | null;
};

export const metadataCache = new LRUCache<string, ResolvedVideo>({
  max: 1000,
  ttl: 1000 * 60 * 60, // 1 jam
});

