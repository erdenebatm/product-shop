import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{32}$/.test(id)) return new Response("Not found", { status: 404 });
  const sql = await db();
  const rows = (await sql`SELECT mime, data FROM images WHERE id = ${id}`) as { mime: string; data: string }[];
  if (!rows[0]) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(rows[0].data, "base64"), {
    headers: {
      "Content-Type": rows[0].mime,
      // Зураг бүр шинэ id-тай тул үүрд кэшлэж болно
      "Cache-Control": "public, max-age=31536000, immutable",
      "CDN-Cache-Control": "public, s-maxage=31536000, immutable",
    },
  });
}
