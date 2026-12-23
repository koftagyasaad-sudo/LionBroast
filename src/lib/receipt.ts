"use client";

import type { AdminOrder } from "@/lib/admin-types";

const esc = (v: unknown) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const TYPE: Record<string, string> = { delivery: "دليفري", takeaway: "تيك أواي", dinein: "حجز ترابيزة" };
const PAY: Record<string, string> = { cash: "كاش", wallet: "محفظة", instapay: "انستا باي" };

export function receiptHtml(o: AdminOrder): string {
  const row = (a: string, b: string, strong = false) => `<div class="r${strong ? " b" : ""}"><span>${a}</span><span>${b}</span></div>`;
  const when = new Date(o.createdAt).toLocaleString("ar-EG", { timeZone: "Africa/Cairo", dateStyle: "short", timeStyle: "short" });
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(o.orderNumber)}</title><style>
@page{size:80mm auto;margin:0}*{box-sizing:border-box;margin:0}body{width:72mm;margin:0 auto;padding:4mm 0;font:13px/1.55 Tahoma,Arial,sans-serif;color:#000}
h1{font-size:19px;text-align:center}.c{text-align:center}.n{font-size:17px;font-weight:700;direction:ltr;text-align:center;margin:4px 0}
hr{border:0;border-top:1px dashed #000;margin:6px 0}.r{display:flex;justify-content:space-between;gap:8px}.b{font-weight:700;font-size:16px}.i{font-weight:700}.note{border:1px solid #000;padding:4px 6px;margin-top:6px;white-space:pre-wrap;font-weight:700}
</style></head><body><h1>بروست الأسد</h1><div class="n">${esc(o.orderNumber)}</div><div class="c">${esc(when)}</div>
<div class="c b">${esc(TYPE[o.orderType ?? "delivery"] ?? "دليفري")} - ${esc(PAY[o.paymentMethod ?? "cash"] ?? "كاش")}</div><hr>
<div class="i">${esc(o.customerName)}</div><div dir="ltr" style="text-align:right">${esc(o.primaryPhone)}</div><div>${esc(o.deliveryZone)}</div><div>${esc(o.address)}</div><hr>
${o.items.map((i) => row(`${esc(i.quantity ?? i.qty ?? 1)} × ${esc(i.nameAr)}`, esc(Math.round((i.price ?? i.unitPrice ?? 0) * (i.quantity ?? i.qty ?? 1) * 100) / 100), false)).join("")}<hr>
${row("المجموع", esc(o.subtotal))}${Number(o.discount) > 0 ? row("خصم أول طلب", `-${esc(o.discount)}`) : ""}${Number(o.pointsDiscount) > 0 ? row("خصم نقاط", `-${esc(o.pointsDiscount)}`) : ""}
${o.orderType === "delivery" ? row("التوصيل", o.needsFee ? "يتحدد" : esc(o.deliveryFee)) : ""}${row("الإجمالي", `${esc(o.total)} ج.م`, true)}
${o.notes ? `<div class="note">${esc(o.notes)}</div>` : ""}</body></html>`;
}

/** Prints an 80 mm kitchen / delivery receipt with the browser's own print window. */
export function printReceipt(o: AdminOrder) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;width:0;height:0;border:0;inset-inline-end:0;bottom:0";
  frame.srcdoc = receiptHtml(o);
  frame.onload = () => {
    const w = frame.contentWindow;
    if (!w) return;
    w.onafterprint = () => frame.remove();
    w.focus();
    w.print();
    setTimeout(() => frame.remove(), 60_000);
  };
  document.body.appendChild(frame);
}
