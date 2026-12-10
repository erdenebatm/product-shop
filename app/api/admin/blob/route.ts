import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { isAdmin } from "@/lib/admin-auth";

export const dynamic = "force-dynamic";

// Бичлэгийг браузер шууд Vercel Blob руу илгээнэ (4.5MB-ын хязгаар хамаарахгүй).
// Энэ route зөвхөн нэвтэрсэн админд түр зөвшөөрлийн токен өгнө.
export async function POST(req: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN)
    return NextResponse.json({ error: "Vercel Blob холбогдоогүй байна" }, { status: 503 });
  const body = (await req.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => {
        if (!(await isAdmin())) throw new Error("Нэвтрэх шаардлагатай");
        return {
          allowedContentTypes: ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"],
          maximumSizeInBytes: 300 * 1024 * 1024,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(json);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Алдаа" }, { status: 400 });
  }
}
