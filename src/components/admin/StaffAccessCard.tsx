"use client";

import { useState } from "react";
import { KeyRound, Loader2, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { deleteStaffAccountAction, saveStaffAccountAction } from "@/app/admin-actions";
import { STAFF_PERM_KEYS, STAFF_PERM_LABELS } from "@/lib/staff-perms";

type Acc = { id: string; name: string; perms?: string[] };

/** Owner-only: manage the orders-only staff accounts (internal name + their own passcode). */
export default function StaffAccessCard({
  accounts,
  counts,
  onChanged,
}: {
  accounts: Acc[];
  counts?: Record<string, number>;
  onChanged?: () => void;
}) {
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [name, setName] = useState("");
  const [pass, setPass] = useState("");
  const [perms, setPerms] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const start = (a: Acc | "new") => {
    setMsg(null);
    setPass("");
    if (a === "new") {
      setPerms([]);
      setName("");
      setEditing("new");
    } else {
      setName(a.name);
      setPerms(a.perms ?? []);
      setEditing(a.id);
    }
  };

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res: any = await saveStaffAccountAction({ id: editing === "new" ? undefined : (editing as string), name, passcode: pass, perms });
      if (res?.success) {
        setEditing(null);
        setPass("");
        onChanged?.();
      } else setMsg(res?.error || "حصلت مشكلة، جرّب تاني.");
    } catch {
      setMsg("تعذر الاتصال بالسيرفر.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (a: Acc) => {
    if (!window.confirm(`حذف حساب "${a.name}"؟ هيتسجل خروجه فوراً.`)) return;
    setBusy(true);
    try {
      await deleteStaffAccountAction(a.id);
      onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="glass rounded-[1.75rem] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-sm font-extrabold">
          <KeyRound className="size-4 text-brand-600" />
          حسابات موظفي الطلبات
        </h3>
        <button onClick={() => start("new")} className="btn btn-primary btn-sm">
          <Plus className="size-4" /> موظف جديد
        </button>
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-ink-2">
        كل موظف بيدخل من صفحة الأدمن بكلمة سر خاصة بيه ويشوف الطلبات بس. الاسم هنا داخلي (مش بيتكتب في الدخول) وبيظهر على الطلبات ليك إنت بس عشان تعرف مين اشتغل عليها.
      </p>

      <div className="mt-3 space-y-2">
        {accounts.length === 0 && editing !== "new" && <p className="rounded-xl border border-dashed border-line p-3 text-center text-[11px] text-ink-2">مفيش موظفين لسه.</p>}
        {accounts.map((a) => (
          <div key={a.id} className="rounded-2xl border border-line bg-surface p-3">
            {editing === a.id ? (
              renderForm()
            ) : (
              <div className="flex items-center gap-2">
                <span className="grid size-9 place-items-center rounded-full bg-brand-500/15 text-brand-600">
                  <UserRound className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{a.name}</p>
                  <p className="text-[10px] font-bold text-ink-2">
                    {counts?.[a.name] ?? 0} طلب اشتغل عليه · {a.perms?.length ? `صلاحيات: الطلبات + ${a.perms.length}` : "الطلبات بس"}
                  </p>
                </div>
                <button onClick={() => start(a)} className="btn btn-glass btn-sm">
                  <Pencil className="size-3.5" /> تعديل / كلمة السر
                </button>
                <button onClick={() => remove(a)} disabled={busy} aria-label="حذف" className="btn btn-glass btn-sm !text-red-500">
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}
        {editing === "new" && (
          <div className="rounded-2xl border border-brand-500/40 bg-surface p-3">
            {renderForm()}
          </div>
        )}
      </div>
    </div>
  );

  function renderForm() {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="الاسم الداخلي (مثلاً: أحمد - شيفت الصبح)"
            className="min-w-0 flex-1 rounded-2xl border border-line bg-bg px-3.5 py-2.5 text-xs font-bold text-ink outline-none focus:border-orange-500"
          />
          <input
            type="text"
            dir="ltr"
            autoComplete="off"
            value={pass}
            onChange={(e) => setPass(e.target.value)}
            placeholder={editing === "new" ? "كلمة سر الدخول (8 حروف/أرقام على الأقل)" : "كلمة سر جديدة (سيبها فاضية لو مش هتغيرها)"}
            className="min-w-0 flex-1 rounded-2xl border border-line bg-bg px-3.5 py-2.5 text-xs font-bold text-ink outline-none focus:border-orange-500"
          />
        </div>
        <div className="rounded-2xl border border-line bg-bg p-3">
          <p className="mb-2 text-[11px] font-extrabold">الأقسام اللي يشوفها (الطلبات دايماً متاحة)</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {STAFF_PERM_KEYS.map((k) => (
              <label key={k} className="flex cursor-pointer items-center gap-2 text-[11px] font-bold">
                <input
                  type="checkbox"
                  checked={perms.includes(k)}
                  onChange={(e) => setPerms((p) => (e.target.checked ? [...p, k] : p.filter((x) => x !== k)))}
                  className="size-4 accent-orange-500"
                />
                {STAFF_PERM_LABELS[k]}
              </label>
            ))}
          </div>
          <p className="mt-2 text-[10px] text-ink-2">أي قسم تفتحه، الموظف يقدر يعدّل فيه ويحفظ. حذف الطلبات وحسابات الموظفين ليك إنت بس.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={save} disabled={busy || !name.trim() || (editing === "new" && pass.trim().length < 8) || (!!pass.trim() && pass.trim().length < 8)} className="btn btn-primary btn-sm disabled:opacity-50">
            {busy ? <Loader2 className="size-4 animate-spin" /> : null} حفظ
          </button>
          <button onClick={() => setEditing(null)} className="btn btn-glass btn-sm">إلغاء</button>
          {msg && <span className="text-[11px] font-bold text-red-500">{msg}</span>}
        </div>
        {editing !== "new" && pass && <p className="text-[10px] text-ink-2">تغيير كلمة السر هيسجّل خروج الموظف ده من أي جهاز.</p>}
      </div>
    );
  }
}
