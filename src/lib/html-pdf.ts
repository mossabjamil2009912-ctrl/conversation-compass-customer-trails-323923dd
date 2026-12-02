// Renders an HTML document made of fixed A4 `.page` blocks into a real PDF using the
// browser's own text engine (correct Arabic shaping). Each A4 page is drawn separately
// so canvases stay small enough for mobile browsers.
const W = 794; // 210mm at 96dpi
const PH = 1123; // 297mm at 96dpi
const FLAT = "html,body{margin:0!important;padding:0!important;background:#fff!important}.page{margin:0!important;box-shadow:none!important}";

export async function htmlPagesToPdf(fullDoc: string): Promise<Uint8Array> {
  const parsed = new DOMParser().parseFromString(fullDoc, "text/html");
  const css = [...parsed.querySelectorAll("style")].map((s) => s.textContent ?? "").join("\n") + FLAT;
  parsed.querySelectorAll("style,script").forEach((n) => n.remove());
  const body = parsed.body.innerHTML;
  const dir = parsed.documentElement.getAttribute("dir") ?? "rtl";

  const frame = document.createElement("iframe");
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${W}px;height:${PH}px;border:0`;
  document.body.appendChild(frame);
  let H = PH;
  try {
    const d = frame.contentDocument!;
    d.open(); d.write(`<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`); d.close();
    await d.fonts.ready;
    await Promise.all([...d.images].map((im) => (im.complete ? null : new Promise((r) => { im.onload = im.onerror = r; }))));
    H = Math.max(PH, d.body.scrollHeight);
  } finally { frame.remove(); }
  const pages = Math.max(1, Math.round(H / PH));

  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const scale = 2;
  for (let i = 0; i < pages; i++) {
    const xhtml = new XMLSerializer().serializeToString(
      new DOMParser().parseFromString(`<div xmlns="http://www.w3.org/1999/xhtml" dir="${dir}" style="width:${W}px;background:#fff;margin-top:-${i * PH}px"><style>${css}</style>${body}</div>`, "text/html").body.firstElementChild!,
    );
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${PH}"><foreignObject width="100%" height="${H}">${xhtml}</foreignObject></svg>`;
    const img = new Image();
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await img.decode();
    const c = document.createElement("canvas"); c.width = W * scale; c.height = PH * scale;
    const cx = c.getContext("2d")!; cx.fillStyle = "#fff"; cx.fillRect(0, 0, c.width, c.height);
    cx.drawImage(img, 0, 0, c.width, c.height);
    if (i) pdf.addPage();
    pdf.addImage(c.toDataURL("image/jpeg", 0.92), "JPEG", 0, 0, 210, 297);
  }
  return new Uint8Array(pdf.output("arraybuffer"));
}
