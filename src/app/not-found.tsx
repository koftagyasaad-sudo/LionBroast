import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4" dir="rtl">
      <div className="glass-strong max-w-md rounded-[2rem] p-10 text-center">
        <span className="icon-tile mx-auto !size-14">
          <Compass className="size-6" strokeWidth={1.5} />
        </span>
        <h1 className="heading mt-4 text-3xl">الصفحة مش موجودة</h1>
        <p className="mt-2 text-sm text-ink-2">الرابط ده غلط أو اتنقل. ارجع للرئيسية أو شوف المنيو.</p>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary btn-md">
            الرئيسية
          </Link>
          <Link href="/menu" className="btn btn-glass btn-md">
            المنيو
          </Link>
        </div>
      </div>
    </main>
  );
}
