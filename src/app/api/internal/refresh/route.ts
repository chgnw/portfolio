import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Rebuilds the public page from the database. The Docker image is built
 * without database access, so the page baked into it is a placeholder; the
 * container's start script (docker/start.mjs) calls this once after boot with
 * a random token that only it and this process know.
 */
export async function POST(request: NextRequest) {
  const token = process.env.BOOT_TOKEN;
  if (!token || request.headers.get("x-boot-token") !== token) return new NextResponse(null, { status: 404 });
  revalidatePath("/");
  return new NextResponse(null, { status: 204 });
}
