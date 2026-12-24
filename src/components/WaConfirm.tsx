"use client";

import { BadgeCheck, MessageCircle, TriangleAlert } from "lucide-react";
import { useApp, type WaPending } from "@/store/app-store";
import { WHATSAPP_NUMBER } from "@/lib/constants";
import { waLink } from "@/lib/utils";
import { track } from "@/lib/pixel";

/**
 * The last step of every order: sending the ready WhatsApp message. The order is not prepared before the restaurant sees it.
 * The site cannot know whether the message was really sent, so it asks.
 */
export default function WaConfirm({ order, whatsapp }: { order: WaPending; whatsapp?: string }) {
  const update = useApp((s) => s.updateWaPending);

  const opened = () => {
    if (order.opened) return;
    track("Purchase", { currency: "EGP", value: order.total, num_items: order.ids.length, content_type: "product", content_ids: order.ids }, order.orderNumber);
    update({ opened: true });
  };
  const Icon = order.said ? BadgeCheck : TriangleAlert;
  const title = order.said ? "تمام، مستنيين رسالتك توصلنا" : order.opened ? "بعت الرسالة على الواتساب؟" : "طلبك لسه متأكدش";
  const text = order.said
    ? "أول ما نشوفها هنبدأ نجهز طلبك. لو اكتشفت إنها متبعتتش، ابعتها من الزرار ده."
    : order.opened
      ? "لازم تدوس «إرسال» جوه الواتساب. من غير الرسالة الطلب مش هيتجهز."
      : "فاضل خطوة واحدة: ابعت رسالة الطلب الجاهزة على الواتساب. من غيرها الطلب مش هيتجهز.";

  return (
    <div className="text-center" dir="rtl" role="status">
      <span className={`mx-auto grid size-16 place-items-center rounded-full text-white ${order.said ? "bg-emerald-600" : "bg-amber-500"}`}>
        <Icon className="size-8" strokeWidth={1.8} />
      </span>
      <h2 className="heading mt-4 text-2xl md:text-3xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-sm font-semibold leading-relaxed text-ink-2">{text}</p>

      <a
        href={waLink(whatsapp || WHATSAPP_NUMBER, order.waText)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={opened}
        className={`mt-6 flex w-full items-center justify-center gap-2.5 rounded-full font-extrabold transition active:scale-[.98] ${
          order.opened ? "border-2 border-[#128c4a] py-3 text-sm text-[#0f7a40] dark:text-[#4ade80]" : "bg-[#128c4a] py-5 text-lg text-white shadow-[0_14px_34px_-10px_rgba(18,140,74,.75)]"
        }`}
      >
        <MessageCircle className="size-6" strokeWidth={2} />
        {order.opened ? "افتح الواتساب وابعتها" : "ابعت الطلب على واتساب"}
      </a>
      {order.opened && !order.said && (
        <button type="button" onClick={() => update({ said: true })} className="btn btn-primary btn-lg mt-3 w-full">
          أيوه، بعتها
        </button>
      )}

      <p className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-bold text-ink-2">
        <span>
          رقم الطلب <b className="font-mono text-ink" dir="ltr">{order.orderNumber}</b>
        </span>
        <span>
          الإجمالي <b className="text-ink">{order.total} ج.م</b>
        </span>
      </p>
    </div>
  );
}
