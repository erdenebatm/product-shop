"use client";

import { useEffect } from "react";

/**
 * Хулганы баруун товч (context menu) болон зураг/бичлэгийг чирж хадгалахыг хаана.
 * Бичих талбарууд дээр баруун товч хэвийн ажиллана (хуулах/буулгах).
 * Анхаар: дэлгэцийн зураг авахыг ямар ч вэб сайт бүрэн хаах боломжгүй.
 */
export default function NoSave() {
  useEffect(() => {
    const editable = (t: EventTarget | null) =>
      t instanceof HTMLElement && !!t.closest("input, textarea, [contenteditable=true]");
    const onMenu = (e: MouseEvent) => {
      if (!editable(e.target)) e.preventDefault();
    };
    const onDrag = (e: DragEvent) => {
      if (e.target instanceof HTMLImageElement || e.target instanceof HTMLVideoElement) e.preventDefault();
    };
    document.addEventListener("contextmenu", onMenu);
    document.addEventListener("dragstart", onDrag);
    document.documentElement.classList.add("nosave");
    return () => {
      document.removeEventListener("contextmenu", onMenu);
      document.removeEventListener("dragstart", onDrag);
      document.documentElement.classList.remove("nosave");
    };
  }, []);
  return null;
}
