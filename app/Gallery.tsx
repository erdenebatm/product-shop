"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { MediaView } from "@/lib/media";

/** Бүтээгдэхүүний зураг/бичлэг: утсан дээр хуруугаар шударч, компьютер дээр сум/жижиг зургаар солино */
export default function Gallery({ items, alt }: { items: MediaView[]; alt: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      clearTimeout(t);
      t = setTimeout(() => setI(Math.round(el.scrollLeft / el.clientWidth)), 60);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Өөр слайд руу шилжихэд тоглож буй бичлэгийг зогсооно
  useEffect(() => {
    track.current?.querySelectorAll("video").forEach((v) => {
      if (Number(v.dataset.idx) !== i) v.pause();
    });
  }, [i]);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const k = (n + items.length) % items.length;
    el.scrollTo({ left: k * el.clientWidth, behavior: "smooth" });
    setI(k);
  };

  const many = items.length > 1;

  return (
    <div className="gal">
      <div className="gal-stage">
        <div className="gal-track" ref={track}>
          {items.map((m, k) => (
            <div className="gal-slide" key={m.src + k}>
              {m.kind === "image" && (
                <Image
                  src={m.src}
                  alt={k === 0 ? alt : ""}
                  fill
                  sizes="(min-width: 1040px) 540px, (min-width: 860px) 52vw, 100vw"
                  priority={k === 0}
                  unoptimized={!m.src.startsWith("/api/images/")}
                  draggable={false}
                />
              )}
              {m.kind === "video" && (
                // Эхний слайд биш бол бичлэгийг харах хүртэл татахгүй
                <video src={`${m.src}#t=0.1`} data-idx={k} controls playsInline preload={k === 0 || k === i ? "metadata" : "none"}
                  controlsList="nodownload noplaybackrate" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} />
              )}
              {m.kind === "youtube" && (
                <iframe src={m.src} title="Бичлэг" loading="lazy" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              )}
            </div>
          ))}
        </div>
        {many && (
          <>
            <button type="button" className="gal-arrow prev" onClick={() => go(i - 1)} aria-label="Өмнөх">‹</button>
            <button type="button" className="gal-arrow next" onClick={() => go(i + 1)} aria-label="Дараах">›</button>
            <div className="gal-dots">
              {items.map((_, k) => (
                <button type="button" key={k} className={k === i ? "on" : undefined} onClick={() => go(k)} aria-label={`${k + 1}-р зураг`} />
              ))}
            </div>
          </>
        )}
      </div>
      {many && (
        <div className="gal-thumbs">
          {items.map((m, k) => (
            <button type="button" key={m.src + k} className={k === i ? "on" : undefined} onClick={() => go(k)} aria-label={`${k + 1}-р зураг`}>
              {m.kind === "image" ? (
                <Image src={m.thumb} alt="" width={64} height={64} sizes="64px" />
              ) : m.kind === "youtube" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={m.thumb} alt="" loading="lazy" />
              ) : (
                <span className="gal-vthumb" />
              )}
              {m.kind !== "image" && <span className="gal-play">▶</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
