// Uploaded restaurant photos are stored by the backend; pass them through.
import { backend } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const res = await backend(`/media/${key.map(encodeURIComponent).join("/")}`);
  const headers = new Headers();
  for (const name of ["content-type", "cache-control", "x-content-type-options"]) {
    const value = res.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(res.body, { status: res.status, headers });
}
