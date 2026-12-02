import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Plus, X, Check, Pencil, MapPin, LocateFixed, ImagePlus, LogOut } from "lucide-react";
import { adderCheck, adderOptions, adderListMine, adderSaveEngineer, joinOptions, joinLoad, joinSave } from "@/lib/acts-adder.functions";
import { actsUpload } from "@/lib/acts.functions";
import { SPECIALTIES, SERVICE_GROUPS, GOVERNORATES, ENG_STATUS } from "@/lib/acts-data";
import { useBackLayer } from "@/lib/use-back-layer";


const inp = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary";
const btn = "rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground disabled:opacity-50";
const chip = (on: boolean) => `flex min-h-10 w-full items-center justify-center rounded-xl border text-center leading-snug px-3 py-1.5 text-xs font-semibold ${on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`;
const CODE_KEY = "actes-adder-code";
const DRAFT_KEY = "actes-adder-draft";

type Project = { title: string; desc: string; images: string[] };
type Form = { id: string | null; name: string; phone: string; email: string; photo_url: string | null; specialty: string; years_exp: string; services: string[]; skills: string[]; tools: string[]; governorate: string; city: string; extra_locations: string[]; bio: string; projects: Project[] };
const blank = (): Form => ({ id: null, name: "", phone: "", email: "", photo_url: null, specialty: "", years_exp: "", services: [], skills: [], tools: [], governorate: "", city: "", extra_locations: [], bio: "", projects: [] });

/** Square-crop and shrink an image in the browser before upload. */
async function shrink(f: File, size: number, square: boolean): Promise<{ b64: string; mime: string; name: string }> {
  const img = await createImageBitmap(f);
  const s = square ? Math.min(img.width, img.height) : 0;
  const sw = square ? s : img.width, sh = square ? s : img.height;
  const k = Math.min(1, size / Math.max(sw, sh));
  const c = document.createElement("canvas"); c.width = Math.round(sw * k); c.height = Math.round(sh * k);
  c.getContext("2d")!.drawImage(img, square ? (img.width - s) / 2 : 0, square ? (img.height - s) / 2 : 0, sw, sh, 0, 0, c.width, c.height);
  return { b64: c.toDataURL("image/jpeg", 0.85).split(",")[1] ?? "", mime: "image/jpeg", name: f.name.replace(/\.[^.]+$/, "") + ".jpg" };
}

export function AddEngineers() {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => { setCode(sessionStorage.getItem(CODE_KEY)); }, []);
  if (!code) return <Gate onOk={(c) => { sessionStorage.setItem(CODE_KEY, c); setCode(c); }} />;
  return <Adder code={code} onLogout={() => { sessionStorage.removeItem(CODE_KEY); setCode(null); }} />;
}

function Gate({ onOk }: { onOk: (c: string) => void }) {
  const check = useServerFn(adderCheck);
  const [c, setC] = useState("");
  const m = useMutation({ mutationFn: (v: string) => check({ data: { code: v } }), onSuccess: (_r, v) => onOk(v) });
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background p-4">
      <form className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-5" onSubmit={(e) => { e.preventDefault(); m.mutate(c.trim()); }}>
        <h1 className="text-lg font-bold">إضافة مهندسين — ACTES</h1>
        <label className="block space-y-1 text-sm font-semibold"><span>رمز الدخول</span><input type="password" className={inp} value={c} onChange={(e) => setC(e.target.value)} autoFocus /></label>
        {m.error && <p className="text-sm text-destructive">{(m.error as Error).message}</p>}
        <button className={`${btn} w-full`} disabled={!c.trim() || m.isPending}>{m.isPending ? "جارٍ التحقق..." : "دخول"}</button>
      </form>
    </div>
  );
}

function Adder({ code, phone, onLogout }: { code?: string; phone?: string; onLogout: () => void }) {
  const self = phone !== undefined;
  const qc = useQueryClient();
  const loadOpts = useServerFn(adderOptions), loadMine = useServerFn(adderListMine), saveAdder = useServerFn(adderSaveEngineer), up = useServerFn(actsUpload);
  const jOpts = useServerFn(joinOptions), jLoad = useServerFn(joinLoad), jSave = useServerFn(joinSave);
  const opts = useQuery({ queryKey: ["adder-options", self], queryFn: () => self ? jOpts() : loadOpts({ data: { code: code ?? "" } }) });
  const mine = useQuery({ queryKey: ["adder-mine"], queryFn: () => loadMine({ data: { code: code ?? "" } }), enabled: !self });
  const own = useQuery({ queryKey: ["join-own", phone], queryFn: () => jLoad({ data: { phone: phone ?? "" } }), enabled: self });
  const [f, setF] = useState<Form>(() => self ? { ...blank(), phone: phone ?? "" } : blank());
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(0);
  const [locating, setLocating] = useState(false);
  const [newOpts, setNewOpts] = useState({ location: [] as string[], service: [] as string[], specialty: [] as string[] });

  const draftKey = self ? `${DRAFT_KEY}-self-${phone}` : DRAFT_KEY;
  useEffect(() => { try { const d = localStorage.getItem(draftKey); if (d) setF({ ...blank(), ...JSON.parse(d) }); } catch { /* ignore broken draft */ } }, [draftKey]);
  useEffect(() => { const e = own.data; if (e && !localStorage.getItem(draftKey)) setF(toForm(e)); }, [own.data, draftKey]);
  useEffect(() => { if (!done) localStorage.setItem(draftKey, JSON.stringify(f)); }, [f, draftKey]);
  useBackLayer(!!f.id, () => setF(blank()));

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const toggle = (k: "services" | "extra_locations", v: string) => setF((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));
  const remember = (k: keyof typeof newOpts, v: string) => setNewOpts((p) => ({ ...p, [k]: p[k].includes(v) ? p[k] : [...p[k], v] }));

  const upload = async (file: File, square: boolean) => {
    setBusy((n) => n + 1);
    try { const s = await shrink(file, square ? 600 : 1400, square); return (await up({ data: { file_name: s.name, mime: s.mime, b64: s.b64 } })).url; }
    finally { setBusy((n) => n - 1); }
  };

  const m = useMutation({
    mutationFn: () => { const d = {
      code: code ?? "", id: f.id, name: f.name, phone: f.phone, email: f.email, photo_url: f.photo_url, specialty: f.specialty,
      years_exp: f.years_exp ? Math.max(0, Math.min(70, parseInt(f.years_exp) || 0)) : null, services: f.services, skills: f.skills, tools: f.tools,
      governorate: f.governorate, city: f.city, extra_locations: f.extra_locations, bio: f.bio, projects: f.projects, new_options: newOpts,
    }; return self ? jSave({ data: { ...d, phone: phone ?? "" } }) : saveAdder({ data: d }); },
    onSuccess: () => { setDone(true); if (!self) setF(blank()); setNewOpts({ location: [], service: [], specialty: [] }); localStorage.removeItem(draftKey); qc.invalidateQueries({ queryKey: ["join-own"] }); qc.invalidateQueries({ queryKey: ["adder-mine"] }); qc.invalidateQueries({ queryKey: ["adder-options"] }); window.scrollTo({ top: 0 }); },
  });
  if (!self && m.error && /الرمز غير صحيح/.test((m.error as Error).message)) onLogout();
  if (self && done) return <JoinDone onEdit={() => setDone(false)} onLogout={onLogout} />;

  const specialties = [...new Set([...SPECIALTIES, ...(opts.data?.specialty ?? []), ...newOpts.specialty])];
  const locations = [...new Set([...GOVERNORATES, ...(opts.data?.location ?? []), ...newOpts.location])];
  const customServices = [...new Set([...(opts.data?.service ?? []), ...newOpts.service, ...f.services])].filter((x) => !SERVICE_GROUPS.some(([, l]) => l.includes(x)));
  const phoneBad = f.phone.trim() !== "" && !/^[+\d\s-]{6,20}$/.test(f.phone.trim());
  const filled = [f.photo_url, f.name, f.phone, f.governorate || f.extra_locations.length, f.services.length, f.specialty, f.projects.length].filter(Boolean).length;

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async (p) => {
      try {
        const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&accept-language=ar&lat=${p.coords.latitude}&lon=${p.coords.longitude}`);
        const j = await r.json() as { address?: { city?: string; town?: string; village?: string; state?: string } };
        const a = j.address ?? {};
        setF((x) => ({ ...x, city: x.city || a.city || a.town || a.village || "", governorate: x.governorate || GOVERNORATES.find((g) => a.state?.includes(g.replace("محافظة ", ""))) || x.governorate }));
      } catch { /* location lookup is best effort */ } finally { setLocating(false); }
    }, () => setLocating(false));
  };

  return (
    <div dir="rtl" className="mx-auto min-h-screen max-w-2xl space-y-4 bg-background p-4 pb-28">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-bold">{self ? (f.id ? "تعديل طلب الانضمام" : "سجّل بياناتك") : f.id ? "تعديل مهندس" : "إضافة مهندس"} — ACTES</h1>
        <button type="button" onClick={onLogout} className="inline-flex items-center gap-1 text-xs text-muted-foreground"><LogOut className="h-3 w-3" />خروج</button>
      </header>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${(filled / 7) * 100}%` }} /></div>

      {done && <div className="flex items-center justify-between rounded-xl border border-primary bg-primary/5 p-3 text-sm"><span className="flex items-center gap-2 font-bold"><Check className="h-4 w-4 text-primary" />تم الحفظ، وسيظهر بعد المراجعة.</span><button className="text-xs font-bold text-primary" onClick={() => setDone(false)}>إضافة مهندس آخر</button></div>}

      <Card t="الصورة والبيانات">
        <div className="flex items-center gap-4">
          <label className="relative flex h-24 w-24 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-border bg-muted">
            {f.photo_url ? <img src={f.photo_url} alt="" className="h-full w-full object-cover" /> : <Camera className="h-7 w-7 text-muted-foreground" />}
            <input type="file" accept="image/*" className="hidden" aria-label="صورة المهندس" onChange={async (e) => { const file = e.target.files?.[0]; e.target.value = ""; if (file) set("photo_url", await upload(file, true)); }} />
          </label>
          <div className="min-w-0 flex-1 space-y-2">
            <input className={inp} placeholder="الاسم" aria-label="الاسم" value={f.name} onChange={(e) => set("name", e.target.value)} />
            <input className={inp} placeholder="رقم الهاتف / واتساب" aria-label="رقم الهاتف" dir="ltr" inputMode="tel" readOnly={self} value={f.phone} onChange={(e) => set("phone", e.target.value)} />
            {phoneBad && <p className="text-xs text-destructive">رقم الهاتف غير صحيح</p>}
          </div>
        </div>
        <input className={inp} placeholder="البريد الإلكتروني" aria-label="البريد" dir="ltr" value={f.email} onChange={(e) => set("email", e.target.value)} />
      </Card>

      <Card t="الموقع">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-2">
          <select className={inp} aria-label="المحافظة" value={f.governorate} onChange={(e) => set("governorate", e.target.value)}><option value="">المحافظة</option>{locations.map((x) => <option key={x}>{x}</option>)}</select>
          <input className={inp} placeholder="المدينة / المنطقة" aria-label="المدينة" value={f.city} onChange={(e) => set("city", e.target.value)} />
        </div>
        <button type="button" onClick={locate} disabled={locating} className="inline-flex items-center gap-1 text-xs font-semibold text-primary"><LocateFixed className="h-3.5 w-3.5" />{locating ? "جارٍ تحديد الموقع..." : "موقعي الحالي"}</button>
        <p className="pt-1 text-xs font-semibold text-muted-foreground">مناطق أخرى يعمل بها</p>
        <div className="flex flex-wrap gap-2">
          {f.extra_locations.map((x) => <button type="button" key={x} className={chip(true)} onClick={() => toggle("extra_locations", x)}><MapPin className="ml-1 inline h-3 w-3" />{x} ×</button>)}
          <AddOther label="+ موقع آخر" suggestions={locations.filter((x) => x !== f.governorate && !f.extra_locations.includes(x))} onAdd={(v) => { if (!GOVERNORATES.includes(v)) remember("location", v); if (!f.extra_locations.includes(v)) toggle("extra_locations", v); }} />
        </div>
      </Card>

      <Card t="التخصص والخبرة">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {specialties.map((x) => <button type="button" key={x} className={chip(f.specialty === x)} onClick={() => set("specialty", f.specialty === x ? "" : x)}>{x}</button>)}
          {f.specialty && !specialties.includes(f.specialty) && <button type="button" className={chip(true)} onClick={() => set("specialty", "")}>{f.specialty}</button>}
          <AddOther label="+ تخصص آخر" onAdd={(v) => { remember("specialty", v); set("specialty", v); }} />
        </div>
        <label className="flex items-center gap-2 text-sm"><span className="shrink-0">سنوات الخبرة</span><input className={`${inp} w-24`} inputMode="numeric" aria-label="سنوات الخبرة" value={f.years_exp} onChange={(e) => set("years_exp", e.target.value.replace(/\D/g, "").slice(0, 2))} /></label>
      </Card>

      <Card t="الخدمات">
        {SERVICE_GROUPS.map(([g, l]) => (
          <div key={g} className="space-y-1.5"><p className="text-xs font-bold text-muted-foreground">{g}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{l.map((x) => <button type="button" key={x} className={chip(f.services.includes(x))} onClick={() => toggle("services", x)}>{x}</button>)}</div></div>
        ))}
        <div className="space-y-1.5"><p className="text-xs font-bold text-muted-foreground">خدمات أخرى</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {customServices.map((x) => <button type="button" key={x} className={chip(f.services.includes(x))} onClick={() => toggle("services", x)}>{x}</button>)}
            <AddOther label="+ خدمة أخرى" onAdd={(v) => { remember("service", v); if (!f.services.includes(v)) toggle("services", v); }} />
          </div></div>
      </Card>

      <Card t="المشاريع السابقة">
        {f.projects.map((p, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-border p-3">
            <div className="flex items-center gap-2"><input className={inp} placeholder="عنوان المشروع" aria-label={`عنوان المشروع ${i + 1}`} value={p.title} onChange={(e) => set("projects", f.projects.map((x, j) => j === i ? { ...x, title: e.target.value } : x))} />
              <button type="button" aria-label="حذف المشروع" onClick={() => set("projects", f.projects.filter((_, j) => j !== i))}><X className="h-4 w-4 text-muted-foreground" /></button></div>
            <textarea className={inp} rows={2} placeholder="وصف قصير: القدرة، المكان، ما تم تنفيذه" aria-label={`وصف المشروع ${i + 1}`} value={p.desc} onChange={(e) => set("projects", f.projects.map((x, j) => j === i ? { ...x, desc: e.target.value } : x))} />
            <div className="flex flex-wrap gap-2">
              {p.images.map((u) => <div key={u} className="relative h-16 w-16 overflow-hidden rounded-lg"><img src={u} alt="" className="h-full w-full object-cover" /><button type="button" aria-label="حذف الصورة" className="absolute left-0 top-0 rounded-bl bg-background/80 p-0.5" onClick={() => set("projects", f.projects.map((x, j) => j === i ? { ...x, images: x.images.filter((y) => y !== u) } : x))}><X className="h-3 w-3" /></button></div>)}
              {p.images.length < 6 && <label className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-border"><ImagePlus className="h-5 w-5 text-muted-foreground" />
                <input type="file" accept="image/*" multiple className="hidden" aria-label="صور المشروع" onChange={async (e) => { const files = [...(e.target.files ?? [])].slice(0, 6 - p.images.length); e.target.value = ""; for (const file of files) { const u = await upload(file, false); setF((x) => ({ ...x, projects: x.projects.map((y, j) => j === i ? { ...y, images: [...y.images, u].slice(0, 6) } : y) })); } }} /></label>}
            </div>
          </div>
        ))}
        {f.projects.length < 10 && <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-primary" onClick={() => set("projects", [...f.projects, { title: "", desc: "", images: [] }])}><Plus className="h-4 w-4" />إضافة مشروع</button>}
      </Card>

      <Card t="نبذة ومهارات">
        <textarea className={inp} rows={3} placeholder="نبذة قصيرة عن المهندس" aria-label="نبذة" value={f.bio} onChange={(e) => set("bio", e.target.value)} />
        <Tags label="المهارات" values={f.skills} onChange={(v) => set("skills", v)} />
        <Tags label="الأدوات والبرامج" values={f.tools} onChange={(v) => set("tools", v)} />
      </Card>

      {m.error && !/الرمز غير صحيح/.test((m.error as Error).message) && <p className="text-sm text-destructive">{(m.error as Error).message}</p>}
      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 p-3"><div className="mx-auto flex max-w-2xl gap-2">
        <button className={`${btn} flex-1`} disabled={m.isPending || busy > 0 || phoneBad || filled === 0 && !f.bio && !f.email} onClick={() => m.mutate()}>{busy > 0 ? "جارٍ رفع الصور..." : m.isPending ? "جارٍ الحفظ..." : self ? (f.id ? "حفظ التعديل وإرسال" : "حفظ وإرسال الطلب") : f.id ? "حفظ التعديل" : "حفظ المهندس"}</button>
        {f.id && !self && <button className="rounded-xl border border-border px-4 text-sm" onClick={() => setF(blank())}>إلغاء</button>}
      </div></div>

      {!self && <Card t="المهندسون الذين أضفتهم">
        {mine.isLoading && <p className="text-sm text-muted-foreground">جارٍ التحميل...</p>}
        {mine.data?.length === 0 && <p className="text-sm text-muted-foreground">لم تُضف أي مهندس بعد.</p>}
        {mine.data?.map((e) => (
          <div key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b border-border py-2 last:border-0">
            {e.photo_url ? <img src={e.photo_url} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <div className="h-10 w-10 shrink-0 rounded-full bg-muted" />}
            <div className="min-w-0"><p className="truncate text-sm font-bold">{e.name || "مهندس بدون اسم"}</p><p className="truncate text-xs text-muted-foreground">{[e.specialty, e.governorate, ENG_STATUS[e.status] ?? e.status].filter(Boolean).join(" · ")}</p></div>
            <button type="button" className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary" onClick={() => { setDone(false); setF(toForm(e)); window.scrollTo({ top: 0 }); }}><Pencil className="h-3 w-3" />تعديل</button>
          </div>
        ))}
      </Card>}
    </div>
  );
}

type Row = { id: string; name: string; phone: string; email: string | null; photo_url: string | null; specialty: string; years_exp: number | null; services: string[]; skills: string[]; tools: string[]; governorate: string | null; city: string | null; extra_locations: string[]; bio: string | null; projects: unknown };
const toForm = (e: Row): Form => ({ id: e.id, name: e.name, phone: e.phone, email: e.email ?? "", photo_url: e.photo_url, specialty: e.specialty, years_exp: e.years_exp ? String(e.years_exp) : "", services: e.services, skills: e.skills, tools: e.tools, governorate: e.governorate ?? "", city: e.city ?? "", extra_locations: e.extra_locations, bio: e.bio ?? "", projects: (e.projects as Project[] | null) ?? [] });

const JOIN_KEY = "actes-join-phone";
/** Public self-registration: the engineer enters with their phone number only, no code. */
export function JoinEngineers() {
  const [phone, setPhone] = useState<string | null>(null);
  useEffect(() => { setPhone(sessionStorage.getItem(JOIN_KEY)); }, []);
  if (!phone) return <PhoneGate onOk={(p) => { sessionStorage.setItem(JOIN_KEY, p); setPhone(p); }} />;
  return <Adder phone={phone} onLogout={() => { sessionStorage.removeItem(JOIN_KEY); setPhone(null); }} />;
}

function PhoneGate({ onOk }: { onOk: (p: string) => void }) {
  const [p, setP] = useState("");
  const digits = p.replace(/\D/g, "");
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background p-4">
      <form className="w-full max-w-sm space-y-3 rounded-2xl border border-border bg-card p-5" onSubmit={(e) => { e.preventDefault(); if (digits.length >= 6) onOk(digits); }}>
        <h1 className="text-lg font-bold">انضم إلى بوابة مهندسي ACTES</h1>
        <p className="text-sm text-muted-foreground">أدخل رقم هاتفك (واتساب) للبدء بتسجيل بياناتك، أو لتعديل طلب سبق أن أرسلته.</p>
        <label className="block space-y-1 text-sm font-semibold"><span>رقم الهاتف</span><input className={inp} dir="ltr" inputMode="tel" placeholder="07xxxxxxxxx" value={p} onChange={(e) => setP(e.target.value)} autoFocus /></label>
        <button className={`${btn} w-full`} disabled={digits.length < 6 || digits.length > 15}>متابعة</button>
      </form>
    </div>
  );
}

function JoinDone({ onEdit, onLogout }: { onEdit: () => void; onLogout: () => void }) {
  return (
    <div dir="rtl" className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-primary bg-card p-6 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10"><Check className="h-7 w-7 text-primary" /></div>
        <h1 className="text-lg font-bold">تم إرسال طلب استضافتك في بوابة المهندسين بنجاح</h1>
        <p className="text-sm text-muted-foreground">شكراً لك! سيقوم فريق ACTES بمراجعة بياناتك، وعند اعتمادها سيظهر ملفك في بوابة المهندسين ليتمكن العملاء من التواصل معك.</p>
        <div className="flex justify-center gap-3 text-sm"><button className="font-bold text-primary" onClick={onEdit}>تعديل بياناتي</button><button className="text-muted-foreground" onClick={onLogout}>خروج</button></div>
      </div>
    </div>
  );
}

function Card({ t, children }: { t: string; children: ReactNode }) {
  return <section className="space-y-3 rounded-2xl border border-border bg-card p-4"><h2 className="font-bold">{t}</h2>{children}</section>;
}

function AddOther({ label, onAdd, suggestions }: { label: string; onAdd: (v: string) => void; suggestions?: string[] }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState("");
  const add = () => { const t = v.trim(); if (t) onAdd(t); setV(""); setOpen(false); };
  if (!open) return <button type="button" className="rounded-full border border-dashed border-primary px-3 py-1.5 text-xs font-semibold text-primary" onClick={() => setOpen(true)}>{label}</button>;
  const id = `opt-${label}`;
  return (
    <span className="inline-flex items-center gap-1">
      <input autoFocus list={suggestions ? id : undefined} className="w-40 rounded-full border border-primary bg-background px-3 py-1.5 text-xs outline-none" aria-label={label} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } if (e.key === "Escape") setOpen(false); }} />
      {suggestions && <datalist id={id}>{suggestions.map((s) => <option key={s} value={s} />)}</datalist>}
      <button type="button" aria-label="إضافة" onClick={add} className="rounded-full bg-primary p-1.5 text-primary-foreground"><Check className="h-3 w-3" /></button>
      <button type="button" aria-label="إلغاء" onClick={() => setOpen(false)} className="p-1"><X className="h-3 w-3" /></button>
    </span>
  );
}

function Tags({ label, values, onChange }: { label: string; values: string[]; onChange: (v: string[]) => void }) {
  const [v, setV] = useState("");
  const add = () => { const t = v.trim(); if (t && !values.includes(t)) onChange([...values, t]); setV(""); };
  return (
    <div className="space-y-1.5"><p className="text-xs font-bold text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-2">
        {values.map((x) => <button type="button" key={x} className={chip(true)} onClick={() => onChange(values.filter((y) => y !== x))}>{x} ×</button>)}
        <input className="w-40 rounded-full border border-border bg-background px-3 py-1.5 text-xs outline-none focus:border-primary" placeholder="اكتب ثم Enter" aria-label={label} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} onBlur={add} />
      </div></div>
  );
}
