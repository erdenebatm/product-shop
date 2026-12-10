// Сервер ба браузер хоёуланд ашиглагддаг цэвэр функцууд (DB-д хамааралгүй)

export type Media =
  | { type: "image"; id: string }
  | { type: "video"; url: string }
  | { type: "youtube"; id: string };

/** Сайт дээр харуулахад бэлэн хэлбэр */
export type MediaView = { kind: "image" | "video" | "youtube"; src: string; thumb: string };

export const MAX_MEDIA = 10;

export const ytThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

export function mediaView(m: Media): MediaView {
  if (m.type === "image") return { kind: "image", src: `/api/images/${m.id}`, thumb: `/api/images/${m.id}` };
  if (m.type === "video") return { kind: "video", src: m.url, thumb: "" };
  return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${m.id}?playsinline=1&rel=0`, thumb: ytThumb(m.id) };
}

/** YouTube холбоосноос 11 тэмдэгттэй id-г гаргана */
export function youtubeId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
  return m ? m[1] : null;
}

export function isBlobUrl(u: string) {
  try {
    const x = new URL(u);
    return x.protocol === "https:" && x.hostname.endsWith(".blob.vercel-storage.com");
  } catch {
    return false;
  }
}
