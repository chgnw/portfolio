import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { query } from "@/lib/db/client";

/**
 * Rebuilds the public page from the database. The Docker image is built
 * without database access, so the page baked into it is a placeholder; the
 * container's start script (docker/start.mjs) calls this once after boot with
 * a random token that only it and this process know.
 *
 * Answers 503 while the database (or its tables) can't be read yet, e.g. when
 * MySQL starts slower than this container after a reboot. Rebuilding then would
 * cache the "coming soon" placeholder, so the start script waits and retries.
 */
export async function POST(request: NextRequest) {
  const token = process.env.BOOT_TOKEN;
  if (!token || request.headers.get("x-boot-token") !== token) return new NextResponse(null, { status: 404 });

  try {
    // The table the public page reads from. Having no rows (nothing published yet) is fine.
    await query("SELECT 1 FROM tr_publish_history LIMIT 1");
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return new NextResponse(reason, { status: 503 });
  }

  revalidatePath("/");
  return new NextResponse(null, { status: 204 });
}
