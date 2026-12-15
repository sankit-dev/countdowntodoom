// GET  /api/visits            → { total, online }
// POST /api/visits {id}       → records this browser, refreshes its "watching
//                               now" heartbeat, and returns { total, online }.
//
// Counts live in Upstash Redis (Vercel → Storage → Upstash Redis, connected to
// this project; Vercel then sets the env vars below). Until that is connected
// this answers 503 and the footer simply hides the counter.
//
// - total:  unique browsers ever, in a HyperLogLog (tiny, and the same browser
//           posting again doesn't add to it), plus VISITS_OFFSET if set (to
//           start from an earlier count).
// - online: browsers that sent a heartbeat in the last ONLINE_MS, in a sorted
//           set scored by time; stale entries are dropped on every request.

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const OFFSET = Number(process.env.VISITS_OFFSET || 0) || 0;

const TOTAL_KEY = "rtd:visitors";
const ONLINE_KEY = "rtd:online";
/** The page sends a heartbeat every 60 s; anyone silent for longer than this has left. */
const ONLINE_MS = 150_000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

/** Run Redis commands in one round trip (Upstash REST pipeline). */
async function redis(commands: (string | number)[][]): Promise<unknown[]> {
  const r = await fetch(`${URL_}/pipeline`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  const out = (await r.json()) as { result?: unknown; error?: string }[];
  const bad = out.find((x) => x.error);
  if (bad) throw new Error(`redis: ${bad.error}`);
  return out.map((x) => x.result);
}

async function counts(id?: string) {
  const now = Date.now();
  const cmds: (string | number)[][] = [];
  if (id) cmds.push(["PFADD", TOTAL_KEY, id], ["ZADD", ONLINE_KEY, now, id]);
  cmds.push(["ZREMRANGEBYSCORE", ONLINE_KEY, "-inf", now - ONLINE_MS], ["ZCARD", ONLINE_KEY], ["PFCOUNT", TOTAL_KEY]);
  const res = await redis(cmds);
  const [online, total] = res.slice(-2) as number[];
  return { total: total + OFFSET, online: Math.max(online, id ? 1 : 0) };
}

export async function GET() {
  if (!URL_ || !TOKEN) return json({ error: "counter not set up" }, 503);
  try {
    return json(await counts());
  } catch {
    return json({ error: "counter unavailable" }, 502);
  }
}

export async function POST(req: Request) {
  if (!URL_ || !TOKEN) return json({ error: "counter not set up" }, 503);
  let id = "";
  try {
    id = String(((await req.json()) as { id?: unknown }).id || "");
  } catch {
    /* fall through to the check below */
  }
  // The page makes a random UUID per browser; refuse anything else.
  if (!/^[0-9a-f-]{16,64}$/i.test(id)) return json({ error: "bad id" }, 400);
  try {
    return json(await counts(id));
  } catch {
    return json({ error: "counter unavailable" }, 502);
  }
}
