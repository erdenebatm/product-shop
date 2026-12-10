"use client";

import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { MAX_MEDIA, mediaView, youtubeId, type Media } from "@/lib/media";
import { Icon } from "./Icon";

// Утасны том зургийг браузер дээр нь 1400px болгож жижигрүүлээд JPEG болгоно
async function shrink(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => bad(new Error("Зураг уншиж чадсангүй"));
      i.src = url;
    });
    const k = Math.min(1, 1400 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k);
    c.height = Math.round(img.height * k);
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("Хөрвүүлж чадсангүй"))), "image/jpeg", 0.85));
  } finally {
    URL.revokeObjectURL(url);
  }
}

const key = (m: Media) => (m.type === "video" ? m.url : m.id);

export function MediaManager({ initial, blobEnabled }: { initial: Media[]; blobEnabled: boolean }) {
  const [media, setMedia] = useState<Media[]>(initial);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [yt, setYt] = useState("");
  const imgRef = useRef<HTMLInputElement>(null);
  const vidRef = useRef<HTMLInputElement>(null);
  const room = MAX_MEDIA - media.length;

  const move = (k: number, d: number) =>
    setMedia((m) => {
      const j = k + d;
      if (j < 0 || j >= m.length) return m;
      const n = [...m];
      [n[k], n[j]] = [n[j], n[k]];
      return n;
    });
  const remove = (k: number) => setMedia((m) => m.filter((_, i) => i !== k));

  async function addImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []).slice(0, room);
    e.target.value = "";
    setErr("");
    for (let n = 0; n < files.length; n++) {
      setBusy(`Зураг оруулж байна… ${n + 1}/${files.length}`);
      try {
        const blob = await shrink(files[n]);
        const res = await fetch("/api/admin/image", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: blob });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error || "Зураг хадгалж чадсангүй");
        setMedia((m) => [...m, { type: "image", id: j.id }]);
      } catch (x) {
        setErr(x instanceof Error ? x.message : "Алдаа гарлаа");
        break;
      }
    }
    setBusy("");
  }

  async function addVideo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setErr("");
    setBusy("Бичлэг оруулж байна… 0%");
    try {
      const safe = file.name.replace(/[^\w.\-]+/g, "_").slice(-60) || "video.mp4";
      const r = await upload(`product/${safe}`, file, {
        access: "public",
        handleUploadUrl: "/api/admin/blob",
        multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: (p) => setBusy(`Бичлэг оруулж байна… ${Math.round(p.percentage)}%`),
      });
      setMedia((m) => [...m, { type: "video", url: r.url }]);
    } catch (x) {
      setErr("Бичлэг оруулж чадсангүй: " + (x instanceof Error ? x.message : ""));
    }
    setBusy("");
  }

  function addYoutube() {
    const id = youtubeId(yt);
    if (!id) return setErr("YouTube холбоос буруу байна");
    setErr("");
    setMedia((m) => [...m, { type: "youtube", id }]);
    setYt("");
  }

  return (
    <div>
      <input type="hidden" name="media" value={JSON.stringify(media)} />

      {media.length === 0 ? (
        <div className="adm-media-empty">Зураг, бичлэг алга. Доороос нэмнэ үү.</div>
      ) : (
        <div className="adm-media-grid">
          {media.map((m, k) => {
            const v = mediaView(m);
            return (
              <div className="adm-media-item" key={key(m) + k}>
                {v.kind === "video" ? (
                  <video src={`${v.src}#t=0.1`} muted playsInline preload="metadata" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={v.thumb} alt="" />
                )}
                {k === 0 && <span className="adm-media-tag main">Үндсэн</span>}
                {v.kind !== "image" && <span className="adm-media-tag">{v.kind === "video" ? "▶ Бичлэг" : "▶ YouTube"}</span>}
                <div className="adm-media-bar">
                  <button type="button" onClick={() => move(k, -1)} disabled={k === 0} aria-label="Зүүн тийш">←</button>
                  <button type="button" onClick={() => move(k, 1)} disabled={k === media.length - 1} aria-label="Баруун тийш">→</button>
                  <button type="button" className="del" onClick={() => remove(k)} aria-label="Устгах">✕</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {busy && <p className="adm-media-busy">{busy}</p>}
      {err && <p className="adm-flash err" style={{ marginTop: 10 }}>{err}</p>}

      {room > 0 ? (
        <div className="adm-media-add">
          <label className="adm-btn ghost" style={{ cursor: busy ? "wait" : "pointer" }}>
            <Icon name="upload" size={16} /> Зураг нэмэх
            <input ref={imgRef} type="file" accept="image/*" multiple onChange={addImages} hidden disabled={!!busy} />
          </label>
          {blobEnabled && (
            <label className="adm-btn ghost" style={{ cursor: busy ? "wait" : "pointer" }}>
              <Icon name="upload" size={16} /> Бичлэг нэмэх
              <input ref={vidRef} type="file" accept="video/mp4,video/quicktime,video/webm,video/*" onChange={addVideo} hidden disabled={!!busy} />
            </label>
          )}
        </div>
      ) : (
        <p className="adm-muted small">Хамгийн ихдээ {MAX_MEDIA} зураг/бичлэг.</p>
      )}

      {room > 0 && (
        <div className="adm-yt">
          <input value={yt} onChange={(e) => setYt(e.target.value)} placeholder="YouTube холбоос (заавал биш)" className="adm-input"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addYoutube(); } }} />
          <button type="button" className="adm-btn ghost" onClick={addYoutube} disabled={!yt.trim()}>Нэмэх</button>
        </div>
      )}

      <p className="adm-muted small">
        ← → товчоор дарааллыг солино; эхнийх нь үндсэн зураг болно. Хадгалах товч дарахаар сайт дээр гарна.
        {!blobEnabled && " Бичлэгийн файл оруулахын тулд Vercel дээр Blob санг холбоно (эсвэл YouTube холбоос ашиглана)."}
      </p>
    </div>
  );
}
