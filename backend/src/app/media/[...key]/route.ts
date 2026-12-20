import { getPhoto } from "@/lib/storage";

// Serves restaurant photos from the private bucket. Each upload gets a new key, so responses never change.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const photo = await getPhoto(key.join("/"));
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.body, {
    headers: {
      "Content-Type": photo.type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
