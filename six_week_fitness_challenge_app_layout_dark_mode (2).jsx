import React, { useEffect, useMemo, useState, createContext, useContext } from "react";
import { CheckSquare, ClipboardList, CalendarCheck2, Salad, Dumbbell, Brain, BedDouble, Sparkles, ChevronLeft, ChevronRight, Plus, Minus, Image as ImageIcon, Upload, Home, BarChart3, Settings as SettingsIcon, LogOut } from "lucide-react";

/**
 * Six‑Week Fitness Challenge — Mobile Layout (Dark Mode) + Auth (Mock/Supabase-ready)
 *
 * New:
 * - Login and Sign Up screens (mobile friendly)
 * - Mock auth provider with a built‑in dummy account you can use immediately
 * - Hooks ready to swap to Supabase later
 *
 * Dummy account (built‑in):
 *   email: demo@soulfitness.app
 *   password: demo1234
 *
 * Notes:
 * - All auth state persists in localStorage under `sf_auth_user`.
 * - Replace MockAuth with Supabase by wiring supabase-js and calling signIn/signUp.
 */

// =============== AUTH LAYER (Mock, swap with Supabase later) ===============

type User = { id: string; email: string; name?: string } | null;

type AuthContextType = {
  user: User;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<AuthContextType | undefined>(undefined);

const DUMMY = { id: "00000000-0000-0000-0000-000000000001", email: "demo@soulfitness.app", name: "Demo User", password: "demo1234" };

function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("Auth context missing");
  return ctx;
}

function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem("sf_auth_user");
    if (saved) setUser(JSON.parse(saved));
    setLoading(false);
  }, []);

  async function signIn(email: string, password: string) {
    // Mocked: Accept dummy account, or accept any account previously "signed up" in localStorage db
    const db = JSON.parse(localStorage.getItem("sf_users_db") || "{}");
    const record = email === DUMMY.email ? { id: DUMMY.id, email: DUMMY.email, name: DUMMY.name, password: DUMMY.password } : db[email];
    if (!record || record.password !== password) throw new Error("Invalid email or password");
    const u = { id: record.id, email: record.email, name: record.name };
    setUser(u);
    localStorage.setItem("sf_auth_user", JSON.stringify(u));
  }

  async function signUp(name: string, email: string, password: string) {
    // Very lightweight validation
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("Invalid email");
    if ((password || "").length < 6) throw new Error("Password must be at least 6 characters");
    const db = JSON.parse(localStorage.getItem("sf_users_db") || "{}");
    if (db[email]) throw new Error("Account already exists");
    const id = crypto?.randomUUID ? crypto.randomUUID() : String(Date.now());
    db[email] = { id, email, name, password };
    localStorage.setItem("sf_users_db", JSON.stringify(db));
    // auto sign-in
    const u = { id, email, name };
    setUser(u);
    localStorage.setItem("sf_auth_user", JSON.stringify(u));
  }

  async function signOut() {
    setUser(null);
    localStorage.removeItem("sf_auth_user");
  }

  const value: AuthContextType = { user, loading, signIn, signUp, signOut };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

// =============== UI Primitives ===============

const categories = [
  { key: "physical", label: "Physical", icon: Dumbbell },
  { key: "nutrition", label: "Nutrition", icon: Salad },
  { key: "recovery", label: "Recovery", icon: BedDouble },
  { key: "mental", label: "Mental", icon: Brain },
  { key: "soul", label: "Soul", icon: Sparkles },
] as const;

type CatKey = typeof categories[number]["key"];

const defaultHabits: Record<string, string[]> = {
  physical: ["20‑min walk/jog", "Stairs instead of lift"],
  nutrition: ["Track macros", "2L water"],
  recovery: ["5‑min stretch before bed", "7–8h sleep"],
  mental: ["Journal 5 min (3x)", "Read 10 pages"],
  soul: ["15‑min outdoors (4x)", "1 creative session"],
};

const days = ["M", "T", "W", "T", "F", "S", "S"]; // compact labels for mobile

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="w-full h-2 rounded-full bg-zinc-800 overflow-hidden">
      <div className="h-full bg-emerald-500 transition-all" style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow-lg backdrop-blur p-4 ${className}`}>{children}</div>
  );
}

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-12 h-7 rounded-full transition-colors ${checked ? "bg-emerald-500" : "bg-zinc-700"} relative focus:outline-none`}
      aria-pressed={checked}
    >
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-6" : "left-1"}`} />
    </button>
  );
}

function WeekStepper({ week, setWeek, max = 6 }: { week: number; setWeek: (n: number) => void; max?: number }) {
  return (
    <div className="flex items-center gap-3">
      <button
        className="p-2 rounded-xl border border-zinc-800 active:scale-95"
        onClick={() => setWeek(Math.max(1, week - 1))}
        aria-label="Previous week"
      >
        <ChevronLeft className="h-5 w-5" />
      </button>
      <span className="text-sm text-zinc-300">Week</span>
      <span className="text-2xl font-bold">{week}</span>
      <button
        className="p-2 rounded-xl border border-zinc-800 active:scale-95"
        onClick={() => setWeek(Math.min(max, week + 1))}
        aria-label="Next week"
      >
        <ChevronRight className="h-5 w-5" />
      </button>
    </div>
  );
}

function HabitPicker({
  selected,
  setSelected,
}: {
  selected: Record<string, string[]>;
  setSelected: (next: Record<string, string[]>) => void;
}) {
  return (
    <div className="space-y-4">
      {categories.map(({ key, label, icon: Icon }) => (
        <Card key={key}>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Icon className="h-5 w-5 text-emerald-400" />
              <h3 className="font-semibold">{label}</h3>
            </div>
            <span className="text-xs text-zinc-400">choose up to 2</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {defaultHabits[key].map((h) => {
              const active = selected[key]?.includes(h);
              return (
                <button
                  key={h}
                  onClick={() => {
                    const current = new Set(selected[key] || []);
                    if (active) current.delete(h); else if (current.size < 2) current.add(h);
                    setSelected({ ...selected, [key]: Array.from(current) });
                  }}
                  className={`text-sm px-3 py-2 rounded-xl border ${
                    active ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 active:bg-zinc-800"
                  }`}
                >
                  {h}
                </button>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}

function WeeklyChecklist({
  week,
  selections,
  check,
  setCheck,
}: {
  week: number;
  selections: Record<string, string[]>;
  check: Record<string, boolean>;
  setCheck: (next: Record<string, boolean>) => void;
}) {
  const rows = useMemo(() => {
    const list: { idBase: string; label: string }[] = [];
    for (const c of categories) {
      for (const h of selections[c.key] || []) {
        list.push({ idBase: `${week}-${c.key}-${h}`, label: `${c.label}: ${h}` });
      }
    }
    return list;
  }, [week, selections]);

  const completion = useMemo(() => {
    const total = rows.length * 7;
    const done = Object.entries(check).filter(([k, v]) => k.startsWith(`${week}-`) && v).length;
    return total ? Math.round((done / total) * 100) : 0;
  }, [check, rows, week]);

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-emerald-400" />
          <h3 className="font-semibold">Weekly Checklist</h3>
        </div>
        <WeekStepper week={week} setWeek={() => {}} />
      </div>

      <div className="mb-4">
        <ProgressBar value={completion} />
        <div className="mt-1 text-xs text-zinc-400">{completion}% complete</div>
      </div>

      {rows.length === 0 && (
        <div className="text-sm text-zinc-400 text-center py-4">Choose habits on the Plan tab to populate your checklist.</div>
      )}

      <div className="space-y-3">
        {rows.map(({ idBase, label }) => (
          <div key={idBase} className="flex flex-col gap-2">
            <div className="text-sm font-medium">{label}</div>
            <div className="flex items-center justify-between gap-2">
              {days.map((d, idx) => {
                const key = `${idBase}-${idx}`;
                const active = !!check[key];
                return (
                  <button
                    key={key}
                    onClick={() => setCheck({ ...check, [key]: !active })}
                    className={`flex-1 h-10 rounded-xl border text-sm font-medium ${
                      active ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-700 active:bg-zinc-800"
                    }`}
                    aria-label={`Toggle ${label} ${d}`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

// ================= Nutrition OCR Utilities (exported for tests) =================
export function parseCronometerText(txt: string) {
  const normal = txt.replace(/\u2013|\u2014/g, "-");
  const t = normal.replace(/\n+/g, " ").replace(/\s+/g, " ").toLowerCase();

  const slashSecond = (key: string, unit?: string) => {
    const keyRe = new RegExp(`${key}[^\n]*?([0-9]+(?:\.[0-9]+)?)\s*\/\s*([0-9]+(?:\.[0-9]+)?)`);
    const m = t.match(keyRe);
    if (m) return parseFloat(m[2]);
    const numRe = new RegExp(`${key}[^0-9]*([0-9]+(?:\\.[0-9]+)?)${unit ? `\\s*${unit}` : ""}`);
    const n = t.match(numRe);
    return n ? parseFloat(n[1]) : undefined;
  };

  const energy = slashSecond("energy|kcal", "kcal");
  const protein = slashSecond("protein", "g");
  const carbs = slashSecond("net\\s*carb|carb", "g");
  const fat = slashSecond("fat", "g");

  return { energy, protein, carbs, fat } as { energy?: number; protein?: number; carbs?: number; fat?: number };
}

// Parser tests
(function test_parse() {
  try {
    const sample = "Energy - 0.0 / 2941.9 kcal  Protein - 0.0 / 183.9 g  Net Carbs - 0.0 / 331.0 g  Fat - 0.0 / 98.1 g";
    const r = parseCronometerText(sample);
    console.assert(Math.abs((r.energy ?? 0) - 2941.9) < 0.01, "energy parse fail");
    console.assert(Math.abs((r.protein ?? 0) - 183.9) < 0.01, "protein parse fail");
    console.assert(Math.abs((r.carbs ?? 0) - 331.0) < 0.01, "carbs parse fail");
    console.assert(Math.abs((r.fat ?? 0) - 98.1) < 0.01, "fat parse fail");

    const alt = "Consumed 1200 kcal Remaining 800 kcal Energy 1200 / 2000 kcal Protein 75 g Carbs 220 g Fat 60 g";
    const r2 = parseCronometerText(alt);
    console.assert((r2.energy ?? 0) === 2000, "energy total pick fail");
    console.assert((r2.protein ?? 0) === 75, "protein fail");
    console.assert((r2.carbs ?? 0) === 220, "carbs total fallback fail");
    console.assert((r2.fat ?? 0) === 60, "fat fail");
  } catch {}
})();

// ================= Cronometer OCR Importer =================
function CronoImporter({ onSuccess, setTotals }: { onSuccess: () => void; setTotals: (t: { energy?: number; protein?: number; carbs?: number; fat?: number }) => void }) {
  const [img, setImg] = useState<string | null>(null);
  const [status, setStatus] = useState<string>("");

  async function onFile(file: File) {
    const url = URL.createObjectURL(file);
    setImg(url);
    setStatus("Loading OCR engine…");
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker();
      setStatus("Initialising language…");
      await worker.load();
      await worker.loadLanguage("eng");
      await worker.initialize("eng");
      setStatus("Recognising text…");
      const { data } = await worker.recognize(url);
      await worker.terminate();
      const vals = parseCronometerText(data?.text || "");
      setTotals(vals);
      setStatus("Parsed from image.");
      onSuccess();
    } catch (e) {
      console.error(e);
      setStatus("OCR failed. Use example values or paste text manually.");
    }
  }

  return (
    <Card>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-emerald-400" />
          <div className="font-medium">Import from nutrition screenshot</div>
        </div>
        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-zinc-800 active:bg-zinc-900 cursor-pointer text-sm">
          <Upload className="h-4 w-4" /> Select Image
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target && e.target.files && onFile(e.target.files[0])} />
        </label>
      </div>
      {status ? <div className="text-xs text-zinc-400 mb-3">{status}</div> : null}
      {img ? <img alt="preview" src={img} className="rounded-xl border border-zinc-800 max-h-56 w-full object-contain" /> : null}
      <div className="mt-3 flex flex-wrap gap-2 text-xs text-zinc-400">
        <button className="px-3 py-2 rounded-xl border border-zinc-800 active:bg-zinc-900" onClick={() => { setTotals({ energy: 2941.9, protein: 183.9, carbs: 331.0, fat: 98.1 }); onSuccess(); }}>Fill Example Values</button>
        <span>We capture totals; if only "Carbs" appears, we use total carbs.</span>
      </div>
    </Card>
  );
}

// ================= Nutrition logger =================
function MealLogger({ onNutritionComplete }: { onNutritionComplete: () => void }) {
  const [water, setWater] = useState(0);
  const [sleep, setSleep] = useState(7);
  const [rating, setRating] = useState(7);
  const [totals, setTotals] = useState<{ energy?: number; protein?: number; carbs?: number; fat?: number }>({});

  const Counter = ({ value, setValue, step = 1, label }: { value: number; setValue: (n: number) => void; step?: number; label: string }) => (
    <div className="flex items-center gap-3">
      <button className="p-3 rounded-xl border border-zinc-800 active:bg-zinc-800" onClick={() => setValue(Math.max(0, value - step))}><Minus className="h-4 w-4" /></button>
      <span className="w-12 text-center font-mono">{value}</span>
      <button className="p-3 rounded-xl border border-zinc-800 active:bg-zinc-800" onClick={() => setValue(value + step)}><Plus className="h-4 w-4" /></button>
      <span className="text-xs text-zinc-400">{label}</span>
    </div>
  );

  return (
    <div className="space-y-4">
      <CronoImporter setTotals={setTotals} onSuccess={onNutritionComplete} />

      <Card>
        <div className="text-sm text-zinc-400 mb-2">Meals</div>
        {["Breakfast", "Lunch", "Dinner", "Snacks"].map((m) => (
          <div key={m} className="mb-4">
            <div className="font-medium mb-1">{m}</div>
            <input placeholder={`${m} – notes`} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-sm" />
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
              {["Protein", "Carbs", "Fats"].map((p) => (
                <input key={p} placeholder={p} className="bg-zinc-950 border border-zinc-800 rounded-xl px-2 py-2" />
              ))}
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <div className="text-sm text-zinc-400 mb-2">Summary (Totals)</div>
        <div className="space-y-3">
          {totals.energy !== undefined && (
            <div className="text-sm"><span className="text-zinc-400">Energy:</span> <span className="font-semibold">{totals.energy} kcal</span></div>
          )}
          {totals.protein !== undefined && (
            <div className="text-sm"><span className="text-zinc-400">Protein:</span> <span className="font-semibold">{totals.protein} g</span></div>
          )}
          {totals.carbs !== undefined && (
            <div className="text-sm"><span className="text-zinc-400">Carbs (total):</span> <span className="font-semibold">{totals.carbs} g</span></div>
          )}
          {totals.fat !== undefined && (
            <div className="text-sm"><span className="text-zinc-400">Fat:</span> <span className="font-semibold">{totals.fat} g</span></div>
          )}
          <Counter value={water} setValue={setWater} label="cups water" />
          <Counter value={sleep} setValue={setSleep} label="hours sleep" step={0.5} />
          <Counter value={rating} setValue={setRating} label="day rating /10" />
        </div>
      </Card>

      <Card>
        <div className="text-sm text-zinc-400 mb-2">Notes</div>
        <textarea className="w-full h-40 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-sm" placeholder="Reflection, triggers, wins…" />
      </Card>
    </div>
  );
}

function Settings({ enabled, setEnabled, onSignOut }: { enabled: boolean; setEnabled: (b: boolean) => void; onSignOut: () => void }) {
  const { user } = useAuth();
  return (
    <div className="space-y-3">
      <Card>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <h3 className="font-semibold">Daily reminders</h3>
            <p className="text-sm text-zinc-400">Turn on to nudge checklist completion.</p>
          </div>
          <Toggle checked={enabled} onChange={setEnabled} />
        </div>
      </Card>
      <Card>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="text-sm text-zinc-400">Signed in as</div>
            <div className="text-sm font-medium">{user?.email}</div>
          </div>
          <button onClick={onSignOut} className="px-3 py-2 rounded-xl border border-zinc-800 active:bg-zinc-800 flex items-center gap-2">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      </Card>
    </div>
  );
}

// ================= AUTH SCREENS =================
function AuthLayout({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-950 to-black text-zinc-100">
      <div className="mx-auto max-w-md px-4 pt-10 pb-10">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
            <Dumbbell className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Soul Fitness</h1>
            <p className="text-xs text-zinc-400">Six‑Week Challenge</p>
          </div>
        </div>
        <Card>
          <h2 className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="text-sm text-zinc-400 mt-1">{subtitle}</p>}
          <div className="mt-4 space-y-3">{children}</div>
        </Card>
        <div className="mt-4 text-xs text-zinc-500">
          Tip: try the demo account — <span className="font-mono">demo@soulfitness.app</span> / <span className="font-mono">demo1234</span>
        </div>
      </div>
    </div>
  );
}

function LoginScreen({ goSignUp }: { goSignUp: () => void }) {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("demo@soulfitness.app");
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("demo1234");
  const [err, setErr] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const emailError = emailTouched && !emailValid ? "Enter a valid email address" : "";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setEmailTouched(true);
    if (!emailValid) return;
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (e: any) {
      setErr(e?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Log in" subtitle="Welcome back, let’s get moving.">
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <div>
          <input
            className={`w-full bg-zinc-950 border rounded-xl px-3 py-3 text-sm ${emailError ? 'border-red-500' : 'border-zinc-800'}`}
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmailTouched(true)}
            autoComplete="email"
            aria-invalid={!!emailError}
            aria-describedby="login-email-error"
            inputMode="email"
          />
          {emailError && <div id="login-email-error" className="mt-1 text-xs text-red-400">{emailError}</div>}
        </div>
        <input className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-sm" placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        {err && <div className="text-xs text-red-400">{err}</div>}
        <button disabled={loading || !emailValid} className={`w-full py-3 rounded-xl border ${loading || !emailValid ? 'border-zinc-800 text-zinc-500' : 'border-emerald-600 bg-emerald-600/10 active:bg-emerald-700/20'}`}>{loading ? "Signing in…" : "Log in"}</button>
      </form>
      <button onClick={goSignUp} className="w-full py-3 rounded-xl border border-zinc-800 active:bg-zinc-900">Create an account</button>
    </AuthLayout>
  );
}

function SignupScreen({ goLogin }: { goLogin: () => void }) {
  const { signUp } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const emailValid = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim());
  const emailError = emailTouched && !emailValid ? "Enter a valid email address" : "";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setEmailTouched(true);
    if (!emailValid) return;
    setLoading(true);
    try {
      await signUp(name.trim() || "Athlete", email.trim(), password);
    } catch (e: any) {
      setErr(e?.message || "Sign up failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout title="Create account" subtitle="It takes less than a minute.">
      <form onSubmit={onSubmit} className="space-y-3" noValidate>
        <input className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-sm" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
        <div>
          <input
            className={`w-full bg-zinc-950 border rounded-xl px-3 py-3 text-sm ${emailError ? 'border-red-500' : 'border-zinc-800'}`}
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmailTouched(true)}
            autoComplete="email"
            aria-invalid={!!emailError}
            aria-describedby="signup-email-error"
            inputMode="email"
          />
          {emailError && <div id="signup-email-error" className="mt-1 text-xs text-red-400">{emailError}</div>}
        </div>
        <input className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-3 text-sm" placeholder="Password (min 6)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
        {err && <div className="text-xs text-red-400">{err}</div>}
        <button disabled={loading || !emailValid} className={`w-full py-3 rounded-xl border ${loading || !emailValid ? 'border-zinc-800 text-zinc-500' : 'border-emerald-600 bg-emerald-600/10 active:bg-emerald-700/20'}`}>{loading ? "Creating…" : "Sign up"}</button>
      </form>
      <button onClick={goLogin} className="w-full py-3 rounded-xl border border-zinc-800 active:bg-zinc-900">Back to login</button>
    </AuthLayout>
  );
}

// ================= MAIN APP (auth‑gated) =================
function AppShell() {
  const { signOut } = useAuth();
  const [tab, setTab] = useState<"plan" | "week" | "log" | "progress" | "settings">("plan");
  const [week, setWeek] = useState(1);
  const [selections, setSelections] = useState<Record<string, string[]>>({
    physical: [defaultHabits.physical[0]],
    nutrition: [defaultHabits.nutrition[0]],
    recovery: [defaultHabits.recovery[0]],
    mental: [defaultHabits.mental[0]],
    soul: [defaultHabits.soul[0]],
  });
  const [check, setCheck] = useState<Record<string, boolean>>({});
  const [reminders, setReminders] = useState(true);

  function markTodayNutrition() {
    const js = new Date().getDay();
    const dayIdx = js === 0 ? 6 : js - 1; // Mon=0..Sun=6
    const next = { ...check };
    for (const h of selections["nutrition"] || []) {
      next[`${week}-nutrition-${h}-${dayIdx}`] = true;
    }
    setCheck(next);
  }

  const completionByWeek = useMemo(() => {
    const totals: number[] = [];
    for (let w = 1; w <= 6; w++) {
      const wKeys: string[] = [];
      for (const c of categories) {
        for (const h of selections[c.key] || []) {
          wKeys.push(`${w}-${c.key}-${h}`);
        }
      }
      const total = wKeys.length * 7;
      const done = Object.entries(check).filter(([k, v]) => k.startsWith(`${w}-`) && v).length;
      totals.push(total ? Math.round((done / total) * 100) : 0);
    }
    return totals;
  }, [check, selections]);

  const nav = [
    { key: "plan", label: "Plan", icon: Home },
    { key: "week", label: "Checklist", icon: CalendarCheck2 },
    { key: "log", label: "Log", icon: ClipboardList },
    { key: "progress", label: "Progress", icon: BarChart3 },
    { key: "settings", label: "Settings", icon: SettingsIcon },
  ] as const;

  return (
    <div className="min-h-screen text-zinc-100 bg-gradient-to-b from-zinc-950 via-zinc-950 to-black">
      <div className="mx-auto max-w-md px-4 pb-24 pt-4">
        {/* Header */}
        <header className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <Dumbbell className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">Soul Fitness</h1>
              <p className="text-[11px] text-zinc-400">Six‑Week Challenge</p>
            </div>
          </div>
          <WeekStepper week={week} setWeek={setWeek} />
        </header>

        {/* Content */}
        <div className="space-y-4">
          {tab === "plan" && (
            <>
              <Card>
                <div className="space-y-3">
                  <div>
                    <h2 className="text-base font-semibold mb-1">Your focus areas</h2>
                    <p className="text-xs text-zinc-400">Pick 1–2 habits per category.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    {categories.map(({ key, label }) => (
                      <div key={key}>
                        <div className="text-zinc-400 text-xs">{label}</div>
                        <div className="font-medium">{(selections[key] || []).join(" · ") || "None"}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </Card>
              <HabitPicker selected={selections} setSelected={setSelections} />
            </>
          )}

          {tab === "week" && (
            <WeeklyChecklist week={week} selections={selections} check={check} setCheck={setCheck} />
          )}

          {tab === "log" && <MealLogger onNutritionComplete={markTodayNutrition} />}

          {tab === "progress" && (
            <Card>
              <h3 className="font-semibold mb-3">Six‑Week Progress</h3>
              <div className="space-y-2">
                {completionByWeek.map((v, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-12 text-xs text-zinc-400">Week {i + 1}</div>
                    <div className="flex-1"><ProgressBar value={v} /></div>
                    <div className="w-10 text-right text-sm font-semibold">{v}%</div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {tab === "settings" && <Settings enabled={true} setEnabled={() => {}} onSignOut={() => signOut()} />}
        </div>
      </div>

      {/* Bottom Nav */}
      <nav className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-md rounded-2xl border border-zinc-800 bg-zinc-900/70 backdrop-blur px-2 py-2">
        <div className="grid grid-cols-5 gap-1">
          {nav.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setTab(key as any)}
              className={`flex flex-col items-center gap-1 py-2 rounded-xl ${
                key === (tab as any) ? "bg-emerald-500/10 text-emerald-400" : "text-zinc-300 active:bg-zinc-800"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[11px]">{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

// ================= ROOT =================
export default function App() {
  return (
    <AuthProvider>
      <AuthGate />
    </AuthProvider>
  );
}

function AuthGate() {
  const { user, loading } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">("login");
  if (loading) return <div className="min-h-screen flex items-center justify-center text-zinc-400">Loading…</div>;
  if (!user) return mode === "login" ? <LoginScreen goSignUp={() => setMode("signup")} /> : <SignupScreen goLogin={() => setMode("login")} />;
  return <AppShell />;
}
