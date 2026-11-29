"use client";

// First-run wizard: tunes AirMitra to one household in under a minute.
// Every catalog (cities, activities, swap baselines) is fetched from
// GET /api/meta — nothing is hardcoded client-side, and a failed fetch
// is shown honestly instead of falling back to a fake catalog.
// Preferences persist to localStorage via the shared Zustand store.

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Wind, ArrowRight, ArrowLeft, Users, MapPin, HomeIcon, Clock, Recycle,
  Search, GraduationCap, Bus, Bike, ShoppingBasket, DoorOpen, Sofa,
  Building2, Warehouse, Flame, Trash2, Leaf, TrainFront, Car, Layers,
  Radio, ShieldCheck, Check, RefreshCw, TriangleAlert, Sparkles, Loader2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { Aurora, Particles } from "@/components/fx/backgrounds";
import { BlurText, ShinyText } from "@/components/fx/text";
import { SpotlightCard, StarBorder } from "@/components/fx/cards";
import { useAirMitra } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";

// ── backend catalog shapes (GET /api/meta) ──────────────────────────────────

interface CityOption { id: string; name: string; region: string }
interface MetaActivity { id: string; label: string; icon: string; defaultHour: number }
interface MetaOption { id: string; label: string; desc: string }
interface MetaCategory { id: string; label: string; baselineId: string; options: MetaOption[] }
interface Meta { cities: CityOption[]; activities: MetaActivity[]; swapCategories: MetaCategory[] }

// ── icon maps (mirror the modules that consume the same catalogs) ───────────

const ACTIVITY_ICONS: Record<string, LucideIcon> = {
  graduation: GraduationCap, bus: Bus, bike: Bike, shopping: ShoppingBasket, door: DoorOpen,
};
const HOME_TYPES = [
  { id: "apartment", label: "Apartment", icon: Building2 },
  { id: "floor", label: "Builder floor", icon: Sofa },
  { id: "independent", label: "Independent house", icon: Warehouse },
] as const;
const SWAP_CAT_ICONS: Record<string, LucideIcon> = { commute: Bus, heating: Flame, waste: Trash2 };
const SWAP_OPTION_ICONS: Record<string, LucideIcon> = {
  scooter: Bike, car: Car, "ev-scooter": Car, metro: TrainFront, cycle: Bike,
  koora: Flame, coil: Flame, "inverter-ac": Layers, layers: Layers,
  burn: Flame, municipal: Trash2, compost: Leaf,
};

const STEPS = ["Welcome", "Your family", "Your city", "Your home", "Your day", "Your habits", "Ready"] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { toast } = useToast();
  const reduce = useReducedMotion();

  const onboarded = useAirMitra((s) => s.onboarded);
  const familyName = useAirMitra((s) => s.familyName);
  const setFamilyName = useAirMitra((s) => s.setFamilyName);
  const city = useAirMitra((s) => s.city);
  const setCity = useAirMitra((s) => s.setCity);
  const homeType = useAirMitra((s) => s.homeType);
  const setHomeType = useAirMitra((s) => s.setHomeType);
  const roomSqft = useAirMitra((s) => s.roomSqft);
  const setRoomSqft = useAirMitra((s) => s.setRoomSqft);
  const budgetInr = useAirMitra((s) => s.budgetInr);
  const setBudgetInr = useAirMitra((s) => s.setBudgetInr);
  const activities = useAirMitra((s) => s.activities);
  const toggleActivity = useAirMitra((s) => s.toggleActivity);
  const swaps = useAirMitra((s) => s.swaps);
  const setSwap = useAirMitra((s) => s.setSwap);
  const completeOnboarding = useAirMitra((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [metaState, setMetaState] = useState<"loading" | "ready" | "failed">("loading");

  // One fetch serves every step of the wizard — the client bundles no catalog.
  const loadMeta = useCallback(async () => {
    setMetaState("loading");
    try {
      const res = await fetch("/api/meta");
      if (!res.ok) throw new Error("meta failed");
      setMeta((await res.json()) as Meta);
      setMetaState("ready");
    } catch {
      setMeta(null);
      setMetaState("failed");
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const finish = () => {
    completeOnboarding();
    toast({
      title: onboarded ? "Profile updated" : "You're all set",
      description: "Every module now computes around your household profile.",
    });
    router.push("/");
  };

  const last = step === STEPS.length - 1;
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  const selectedCity = useMemo(
    () => meta?.cities.find((c) => c.id === city) ?? null,
    [meta, city],
  );
  const baselineCount = useMemo(
    () => (meta ? meta.swapCategories.filter((c) => swaps[c.id]).length : 0),
    [meta, swaps],
  );

  return (
    <div className="relative flex min-h-screen flex-col bg-stone-950 text-stone-200 selection:bg-emerald-500/30">
      <Aurora />
      <Particles density={40} />

      {/* top bar */}
      <header className="relative z-10 border-b border-white/10">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Wind className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-stone-100">AirMitra</span>
            <Badge variant="secondary" className="ml-1 bg-white/10 text-stone-300">Setup</Badge>
          </div>
          {!last ? (
            <Button variant="ghost" size="sm" onClick={finish} className="text-stone-400">
              Skip for now
            </Button>
          ) : null}
        </div>
      </header>

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-2xl">
          {/* progress */}
          <div className="mb-5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium uppercase tracking-[0.18em] text-emerald-400/90">
                {STEPS[step]}
              </span>
              <span className="text-stone-500">Step {step + 1} of {STEPS.length}</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                initial={false}
                animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
                transition={{ type: "spring", stiffness: 120, damping: 20 }}
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/10 bg-stone-950/70 shadow-2xl backdrop-blur-xl">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step}
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: 42, filter: "blur(6px)" }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: -42, filter: "blur(6px)" }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="p-6 sm:p-8"
              >
                {step === 0 ? <WelcomeStep onStart={next} /> : null}
                {step === 1 ? <FamilyStep /> : null}
                {step === 2 ? <CityStep /> : null}
                {step === 3 ? <HomeStep /> : null}
                {step === 4 ? <AnchorsStep /> : null}
                {step === 5 ? <HabitsStep /> : null}
                {step === 6 ? (
                  <ReadyStep
                    familyName={familyName}
                    selectedCity={selectedCity}
                    homeType={homeType}
                    roomSqft={roomSqft}
                    budgetInr={budgetInr}
                    anchorCount={activities.length}
                    activityCount={meta?.activities.length ?? 0}
                    baselineCount={baselineCount}
                    categoryCount={meta?.swapCategories.length ?? 0}
                    onFinish={finish}
                    onboarded={onboarded}
                  />
                ) : null}
              </motion.div>
            </AnimatePresence>

            {/* nav — hidden on the welcome and ready steps, which own their CTA */}
            {step > 0 && !last ? (
              <div className="flex items-center justify-between border-t border-white/10 bg-white/[0.02] px-6 py-4 sm:px-8">
                <Button variant="ghost" size="sm" onClick={back} className="text-stone-400">
                  <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" /> Back
                </Button>
                <Button
                  size="sm"
                  onClick={next}
                  disabled={metaState === "loading" && (step === 2 || step === 4 || step === 5)}
                  className="bg-emerald-600 text-white hover:bg-emerald-500"
                >
                  {metaState === "loading" && (step === 2 || step === 4 || step === 5) ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" /> Loading catalog…
                    </>
                  ) : (
                    <>
                      Continue <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                    </>
                  )}
                </Button>
              </div>
            ) : null}
          </div>

          <p className="mt-4 text-center text-xs text-stone-500">
            Preferences are stored only in this browser. Air-quality data always arrives live from
            the backend — the wizard bundles no numbers.
          </p>
        </div>
      </main>
    </div>
  );
}

// ── shared step scaffolding ─────────────────────────────────────────────────

function StepHead({ icon: Icon, title, desc }: { icon: LucideIcon; title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4">
      <span className="mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div>
        <h1 className="text-xl font-bold tracking-tight text-stone-100 sm:text-2xl">{title}</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-stone-400">{desc}</p>
      </div>
    </div>
  );
}

function MetaFailed({ onRetry, what }: { onRetry: () => void; what: string }) {
  return (
    <div className="mt-6 flex flex-col items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-4 text-sm text-amber-200">
      <p className="flex items-center gap-2">
        <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
        The {what} catalog could not be fetched, so the options below stay empty rather than showing a fake list.
      </p>
      <Button size="sm" variant="outline" className="border-amber-500/40 text-amber-200 hover:bg-amber-500/10" onClick={onRetry}>
        <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" /> Retry
      </Button>
    </div>
  );
}

// ── step 0 · welcome ────────────────────────────────────────────────────────

function WelcomeStep({ onStart }: { onStart: () => void }) {
  const cards = [
    { icon: Radio, title: "Live feed, zero guesses", body: "Your city's real PM2.5 arrives from the Open-Meteo (CAMS) network — never estimated, never invented." },
    { icon: HomeIcon, title: "Tuned to your home", body: "Room size, home type and budget shape which indoor fixes actually make sense for you." },
    { icon: Clock, title: "Built around your week", body: "Your fixed anchors — school runs, commutes, market days — let the engine move flexible hours out of the smog peaks." },
  ];
  return (
    <div>
      <div className="flex items-center gap-3">
        <Sparkles className="h-5 w-5 text-amber-300" aria-hidden="true" />
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-400/90">
          First run · under a minute
        </p>
      </div>
      <h1 className="mt-4 text-2xl font-bold leading-tight tracking-tight text-stone-50 sm:text-3xl">
        <BlurText text="Three answers make every number yours." />
      </h1>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-stone-400">
        AirMitra computes everything with a deterministic engine and lets Gemini only narrate the
        verified results. Tell it who it is advising, and the advice becomes personal — the numbers
        stay honest either way.
      </p>
      <div className="mt-6 grid gap-3">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <motion.div
              key={c.title}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 + i * 0.12, duration: 0.45 }}
            >
              <SpotlightCard className="flex items-start gap-4 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-stone-100">{c.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-stone-400">{c.body}</p>
                </div>
              </SpotlightCard>
            </motion.div>
          );
        })}
      </div>
      <div className="mt-7">
        <StarBorder color="rgba(16,185,129,0.9)" secondaryColor="rgba(251,191,36,0.5)">
          <Button
            onClick={onStart}
            size="lg"
            className="w-full border-0 bg-transparent text-emerald-200 shadow-none hover:bg-transparent hover:text-emerald-100"
          >
            Begin setup <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </StarBorder>
        <p className="mt-3 text-center text-xs text-stone-500">
          <ShinyText>Stored only in your browser · no account, no server</ShinyText>
        </p>
      </div>
    </div>
  );
}

// ── step 1 · family ─────────────────────────────────────────────────────────

function FamilyStep() {
  const familyName = useAirMitra((s) => s.familyName);
  const setFamilyName = useAirMitra((s) => s.setFamilyName);
  return (
    <div>
      <StepHead
        icon={Users}
        title="Who is AirMitra advising?"
        desc="A name for your household — it appears on the shareable Family Card you can drop into your building's WhatsApp group."
      />
      <div className="mt-6">
        <label htmlFor="family-name" className="text-xs font-medium uppercase tracking-wider text-stone-400">
          Family or RWA name
        </label>
        <Input
          id="family-name"
          value={familyName}
          onChange={(e) => setFamilyName(e.target.value)}
          placeholder="e.g. The Sharmas · Green Residency RWA"
          className="mt-2 border-white/15 bg-white/5 text-stone-100 placeholder:text-stone-600"
          maxLength={40}
        />
        <p className="mt-2 text-xs text-stone-500">Optional — you can leave it blank and add it later.</p>
      </div>
      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-4">
        <p className="text-sm text-stone-300">
          Preview on the card:{" "}
          <span className="font-semibold text-emerald-300">
            {familyName.trim() ? `${familyName.trim()}'s Clean-Air Week` : "Your family's Clean-Air Week"}
          </span>
        </p>
      </div>
    </div>
  );
}

// ── step 2 · city ───────────────────────────────────────────────────────────

function CityStep() {
  const city = useAirMitra((s) => s.city);
  const setCity = useAirMitra((s) => s.setCity);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [metaState, setMetaState] = useState<"loading" | "ready" | "failed">("loading");
  const [filter, setFilter] = useState("");

  const load = useCallback(async () => {
    setMetaState("loading");
    try {
      const res = await fetch("/api/meta");
      if (!res.ok) throw new Error("meta failed");
      setMeta((await res.json()) as Meta);
      setMetaState("ready");
    } catch {
      setMeta(null);
      setMetaState("failed");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(() => {
    if (!meta) return [];
    const q = filter.trim().toLowerCase();
    return q ? meta.cities.filter((c) => `${c.name} ${c.region}`.toLowerCase().includes(q)) : meta.cities;
  }, [meta, filter]);

  return (
    <div>
      <StepHead
        icon={MapPin}
        title="Which city do you breathe in?"
        desc="AirMitra fetches hourly PM2.5 for your city from the live Open-Meteo (CAMS) feed and plans around its GRAP stage."
      />
      {metaState === "ready" ? (
        <>
          <div className="relative mt-6">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" aria-hidden="true" />
            <Input
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Search ${meta?.cities.length ?? 0} cities…`}
              className="border-white/15 bg-white/5 pl-9 text-stone-100 placeholder:text-stone-600"
              aria-label="Filter cities"
            />
          </div>
          <div className="mt-4 grid max-h-[260px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
            {list.map((c, i) => {
              const active = city === c.id;
              return (
                <motion.button
                  key={c.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.3), duration: 0.3 }}
                  onClick={() => setCity(c.id)}
                  aria-pressed={active}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-colors ${
                    active
                      ? "border-emerald-500/50 bg-emerald-500/10"
                      : "border-white/10 bg-white/[0.03] hover:border-white/25"
                  }`}
                >
                  <span>
                    <span className={`block text-sm font-medium ${active ? "text-emerald-200" : "text-stone-200"}`}>
                      {c.name}
                    </span>
                    <span className="block text-xs text-stone-500">{c.region}</span>
                  </span>
                  {active ? <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" /> : null}
                </motion.button>
              );
            })}
            {list.length === 0 ? (
              <p className="col-span-full py-6 text-center text-sm text-stone-500">
                No city matches “{filter}”.
              </p>
            ) : null}
          </div>
        </>
      ) : metaState === "failed" ? (
        <MetaFailed what="city" onRetry={load} />
      ) : (
        <div className="mt-6 grid gap-2 sm:grid-cols-2">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-14 rounded-lg bg-white/5" />
          ))}
        </div>
      )}
    </div>
  );
}

// ── step 3 · home ───────────────────────────────────────────────────────────

function HomeStep() {
  const homeType = useAirMitra((s) => s.homeType);
  const setHomeType = useAirMitra((s) => s.setHomeType);
  const roomSqft = useAirMitra((s) => s.roomSqft);
  const setRoomSqft = useAirMitra((s) => s.setRoomSqft);
  const budgetInr = useAirMitra((s) => s.budgetInr);
  const setBudgetInr = useAirMitra((s) => s.setBudgetInr);
  return (
    <div>
      <StepHead
        icon={HomeIcon}
        title="What does your home look like?"
        desc="These three answers scale the indoor-air maths — a purifier that transforms a bedroom barely dents a draughty hall."
      />
      <div className="mt-6 space-y-6">
        <div>
          <p className="mb-3 text-xs font-medium uppercase tracking-wider text-stone-400">Home type</p>
          <div className="flex flex-wrap gap-2">
            {HOME_TYPES.map((h) => {
              const Icon = h.icon;
              const active = homeType === h.id;
              return (
                <motion.button
                  key={h.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => setHomeType(h.id)}
                  aria-pressed={active}
                  className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm transition-colors ${
                    active
                      ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-200"
                      : "border-white/10 bg-white/[0.03] text-stone-300 hover:border-white/25"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {h.label}
                </motion.button>
              );
            })}
          </div>
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-400">Main room size</p>
            <Badge variant="outline" className="border-white/15 text-stone-300">{roomSqft} sq ft</Badge>
          </div>
          <Slider
            value={[roomSqft]}
            onValueChange={(v) => setRoomSqft(v[0])}
            min={40}
            max={400}
            step={10}
            aria-label="Room size in square feet"
          />
        </div>
        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-stone-400">One-time budget</p>
            <Badge variant="outline" className="border-emerald-500/40 text-emerald-300">
              ₹{budgetInr.toLocaleString("en-IN")}
            </Badge>
          </div>
          <Slider
            value={[budgetInr]}
            onValueChange={(v) => setBudgetInr(v[0])}
            min={0}
            max={30000}
            step={250}
            aria-label="Budget in rupees"
          />
          <p className="mt-2 text-xs text-stone-500">
            Spent once, this winter — the engine ranks indoor hacks by rupee-per-clean-air within this budget.
          </p>
        </div>
      </div>
    </div>
  );
}

// ── step 4 · day anchors ────────────────────────────────────────────────────

function AnchorsStep() {
  const activities = useAirMitra((s) => s.activities);
  const toggleActivity = useAirMitra((s) => s.toggleActivity);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [metaState, setMetaState] = useState<"loading" | "ready" | "failed">("loading");

  const load = useCallback(async () => {
    setMetaState("loading");
    try {
      const res = await fetch("/api/meta");
      if (!res.ok) throw new Error("meta failed");
      setMeta((await res.json()) as Meta);
      setMetaState("ready");
    } catch {
      setMeta(null);
      setMetaState("failed");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <StepHead
        icon={Clock}
        title="Which anchors shape your day?"
        desc="The Day Planner shifts the flexible ones into the cleanest realistic hour — and shows the exact PM2.5 you avoid by moving them."
      />
      {metaState === "ready" ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {meta?.activities.map((a, i) => {
            const Icon = ACTIVITY_ICONS[a.icon] ?? Clock;
            const active = activities.includes(a.id);
            return (
              <motion.button
                key={a.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.04, 0.25), duration: 0.3 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => toggleActivity(a.id)}
                aria-pressed={active}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-colors ${
                  active
                    ? "border-emerald-500/50 bg-emerald-500/10"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25"
                }`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${active ? "text-emerald-300" : "text-stone-500"}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-200">{a.label}</p>
                  <p className="text-xs text-stone-500">usual {String(a.defaultHour).padStart(2, "0")}:00</p>
                </div>
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    active ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-300" : "border-white/15 bg-transparent"
                  }`}
                >
                  {active ? <Check className="h-3.5 w-3.5" /> : null}
                </span>
              </motion.button>
            );
          })}
        </div>
      ) : metaState === "failed" ? (
        <MetaFailed what="activity" onRetry={load} />
      ) : (
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[84px] rounded-xl bg-white/5" />
          ))}
        </div>
      )}
    </div>
  );
}

// ── step 5 · current habits ─────────────────────────────────────────────────

function HabitsStep() {
  const swaps = useAirMitra((s) => s.swaps);
  const setSwap = useAirMitra((s) => s.setSwap);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [metaState, setMetaState] = useState<"loading" | "ready" | "failed">("loading");

  const load = useCallback(async () => {
    setMetaState("loading");
    try {
      const res = await fetch("/api/meta");
      if (!res.ok) throw new Error("meta failed");
      setMeta((await res.json()) as Meta);
      setMetaState("ready");
    } catch {
      setMeta(null);
      setMetaState("failed");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <StepHead
        icon={Recycle}
        title="What does your household do today?"
        desc="These are your baselines. When you later lock in a cleaner swap, the CO₂, PM2.5 and rupee deltas are measured honestly against exactly this."
      />
      {metaState === "ready" ? (
        <div className="mt-6 space-y-5">
          {meta?.swapCategories.map((cat, ci) => {
            const Icon = SWAP_CAT_ICONS[cat.id] ?? Recycle;
            const selected = swaps[cat.id] ?? cat.baselineId;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(ci * 0.08, 0.2), duration: 0.35 }}
              >
                <div className="mb-2 flex items-center gap-2">
                  <Icon className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <p className="text-sm font-semibold text-stone-100">{cat.label}</p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {cat.options.map((o) => {
                    const OptIcon = SWAP_OPTION_ICONS[o.id] ?? Leaf;
                    const active = selected === o.id;
                    return (
                      <motion.button
                        key={`${cat.id}-${o.id}`}
                        type="button"
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setSwap(cat.id, o.id)}
                        aria-pressed={active}
                        className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? "border-emerald-500/50 bg-emerald-500/10"
                            : "border-white/10 bg-white/[0.02] hover:border-white/25"
                        }`}
                      >
                        <OptIcon className={`h-4 w-4 shrink-0 ${active ? "text-emerald-300" : "text-stone-500"}`} aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-sm ${active ? "font-medium text-stone-100" : "text-stone-300"}`}>
                            {o.label}
                          </span>
                          <span className="block truncate text-xs text-stone-500">{o.desc}</span>
                        </span>
                        {active ? <Check className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" /> : null}
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            );
          })}
        </div>
      ) : metaState === "failed" ? (
        <MetaFailed what="habits" onRetry={load} />
      ) : (
        <div className="mt-6 space-y-4">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl bg-white/5" />
          ))}
        </div>
      )}
    </div>
  );
}

// ── step 6 · ready ──────────────────────────────────────────────────────────

function ReadyStep({
  familyName,
  selectedCity,
  homeType,
  roomSqft,
  budgetInr,
  anchorCount,
  activityCount,
  baselineCount,
  categoryCount,
  onFinish,
  onboarded,
}: {
  familyName: string;
  selectedCity: CityOption | null;
  homeType: string;
  roomSqft: number;
  budgetInr: number;
  anchorCount: number;
  activityCount: number;
  baselineCount: number;
  categoryCount: number;
  onFinish: () => void;
  onboarded: boolean;
}) {
  const homeLabel = HOME_TYPES.find((h) => h.id === homeType)?.label ?? homeType;
  const summary = [
    { icon: Users, k: "Household", v: familyName.trim() || "unnamed — you can add it in Impact Ledger" },
    { icon: MapPin, k: "City", v: selectedCity ? `${selectedCity.name} · ${selectedCity.region}` : "kept from before (catalog unavailable)" },
    { icon: HomeIcon, k: "Home", v: `${homeLabel} · ${roomSqft} sq ft · ₹${budgetInr.toLocaleString("en-IN")} budget` },
    { icon: Clock, k: "Day anchors", v: `${anchorCount} of ${activityCount} selected` },
    { icon: Recycle, k: "Baselines set", v: `${baselineCount} of ${categoryCount} habit categories` },
  ];
  return (
    <div>
      <div className="flex items-center gap-3">
        <ShieldCheck className="h-5 w-5 text-emerald-300" aria-hidden="true" />
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-emerald-400/90">
          {onboarded ? "Profile updated" : "Setup complete"}
        </p>
      </div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-stone-50 sm:text-3xl">
        <BlurText text="Every module now computes around your home." />
      </h1>
      <div className="mt-6 space-y-2">
        {summary.map((row, i) => {
          const Icon = row.icon;
          return (
            <motion.div
              key={row.k}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 + i * 0.08, duration: 0.35 }}
              className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-4 py-3"
            >
              <Icon className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
              <span className="w-24 shrink-0 text-xs uppercase tracking-wider text-stone-500">{row.k}</span>
              <span className="min-w-0 flex-1 truncate text-sm text-stone-200">{row.v}</span>
              <Check className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            </motion.div>
          );
        })}
      </div>
      <div className="mt-7">
        <StarBorder color="rgba(16,185,129,0.9)" secondaryColor="rgba(251,191,36,0.5)">
          <Button
            onClick={onFinish}
            size="lg"
            className="w-full border-0 bg-transparent text-emerald-200 shadow-none hover:bg-transparent hover:text-emerald-100"
          >
            {onboarded ? "Update profile & enter" : "Enter AirMitra"}{" "}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Button>
        </StarBorder>
        <p className="mt-3 text-center text-xs text-stone-500">
          You can change any of this later — the Setup button lives in the top bar.
        </p>
      </div>
    </div>
  );
}
