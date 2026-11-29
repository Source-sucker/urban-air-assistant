"use client";

// Hero: aurora + particles backdrop, BlurText headline, RotatingText cycle,
// StarBorder CTA, and a LIVE marquee of real AQI chips pulled from /api/aqi.

import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, Wind, Radio, TriangleAlert, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Aurora, Particles, Marquee } from "@/components/fx/backgrounds";
import { BlurText, RotatingText, ShinyText, GradientText } from "@/components/fx/text";
import { CountUp, SpringNumber } from "@/components/fx/numbers";
import { StarBorder } from "@/components/fx/cards";
import { MODULES } from "@/components/airmitra/nav";

interface ChipData {
  city: string;
  aqi: number;
  bandLabel: string;
  color: string;
  pm25: number;
}

function LiveChip({ d }: { d: ChipData }) {
  return (
    <div className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 backdrop-blur">
      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} aria-hidden="true" />
      <span className="text-sm font-medium text-stone-200">{d.city}</span>
      <span className="text-sm font-bold tabular-nums text-stone-100">
        <SpringNumber value={d.aqi} />
      </span>
      <span className="text-xs text-stone-400">{d.bandLabel} · {d.pm25} µg/m³</span>
    </div>
  );
}

// Pure fetch-and-shape: returns feed data, never touches React state.
async function fetchFeed(): Promise<{ chips: ChipData[]; cityCount: number }> {
  const metaRes = await fetch("/api/meta");
  if (!metaRes.ok) throw new Error("meta failed");
  const meta = (await metaRes.json()) as { cities: Array<{ id: string }> };
  const ids = meta.cities.slice(0, 8).map((c) => c.id);

  const results = await Promise.allSettled(
    ids.map(async (c) => {
      const res = await fetch(`/api/aqi?city=${c}`);
      if (!res.ok) throw new Error("bad status");
      const j = await res.json();
      return {
        city: j.city.name,
        aqi: j.current.aqi,
        bandLabel: j.current.band.label,
        color: j.current.band.color,
        pm25: j.current.pm25,
      } as ChipData;
    }),
  );
  const ok = results
    .filter((r): r is PromiseFulfilledResult<ChipData> => r.status === "fulfilled")
    .map((r) => r.value);
  if (ok.length === 0) throw new Error("feed unavailable");
  return { chips: ok, cityCount: meta.cities.length };
}

export function Hero({ onStart }: { onStart: () => void }) {
  const [chips, setChips] = useState<ChipData[]>([]);
  const [cityCount, setCityCount] = useState<number | null>(null);
  const [feedState, setFeedState] = useState<"loading" | "live" | "unavailable">("loading");

  // The marquee cities are whatever the backend currently serves — no
  // hardcoded list, and no fabricated readings when the feed is down.
  const loadFeed = useCallback(() => {
    fetchFeed()
      .then((r) => {
        setCityCount(r.cityCount);
        setChips(r.chips);
        setFeedState("live");
      })
      .catch(() => {
        setChips([]);
        setFeedState("unavailable");
      });
  }, []);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  return (
    <section className="relative overflow-hidden" aria-labelledby="hero-title">
      <Aurora />
      <Particles />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-10 pt-20 text-center sm:px-6 sm:pt-28">
        <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          <Badge variant="outline" className="gap-2 border-emerald-500/40 bg-emerald-500/10 px-4 py-1.5 text-emerald-200">
            <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            PromptWars Virtual × Google Antigravity · Main Challenge 06
          </Badge>
        </motion.div>

        <h1 id="hero-title" className="mt-8 max-w-4xl text-4xl font-bold leading-[1.1] tracking-tight text-stone-50 sm:text-6xl">
          <BlurText text="Breathe smarter through" delay={0.1} />
          <span className="mt-1 block">
            <span className="mr-3">the</span>
            <GradientText>
              <RotatingText
                words={["winter smog", "severe AQI", "GRAP stages", "rush-hour peaks"]}
                className="font-bold"
              />
            </GradientText>
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.6 }}
          className="mt-6 max-w-2xl text-base leading-relaxed text-stone-400 sm:text-lg"
        >
          AirMitra is a GenAI assistant for families and communities facing urban air
          pollution: low-emission daily routines, indoor air hacks and sustainable swaps —
          tailored to your city and lifestyle, with the direct impact of every choice
          spelled out in verified numbers.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.65, duration: 0.6 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-4"
        >
          <StarBorder color="rgba(16,185,129,0.9)" secondaryColor="rgba(251,191,36,0.5)">
            <Button
              onClick={onStart}
              size="lg"
              className="border-0 bg-transparent text-emerald-200 shadow-none hover:bg-transparent hover:text-emerald-100"
            >
              Explore the five modules
              <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
            </Button>
          </StarBorder>
          <Button
            variant="ghost"
            size="lg"
            onClick={() => document.getElementById("honest")?.scrollIntoView({ behavior: "smooth" })}
            className="text-stone-300"
          >
            <ShieldCheck className="mr-2 h-4 w-4 text-emerald-400" aria-hidden="true" />
            How it stays honest
          </Button>
        </motion.div>

        {/* stats */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8, duration: 0.8 }}
          className="mt-12 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {[
            { v: MODULES.length, suffix: "", label: "working modules", pending: false },
            { v: cityCount ?? 0, suffix: "", label: "cities with live data", pending: cityCount === null },
            { v: 24, suffix: "h", label: "planning horizon", pending: false },
            { v: 0, suffix: "", label: "invented numbers", pending: false },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur">
              <p className="text-3xl font-bold text-stone-50">
                {s.pending ? <span className="text-stone-500">…</span> : <CountUp to={s.v} suffix={s.suffix} />}
              </p>
              <p className="mt-1 text-xs text-stone-400"><ShinyText>{s.label}</ShinyText></p>
            </div>
          ))}
        </motion.div>
      </div>

      {/* LIVE AQI marquee — real readings only, honest state when down */}
      <div className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        {feedState === "live" && chips.length > 0 ? (
          <>
            <div className="mb-3 flex items-center justify-center gap-2 text-[11px] uppercase tracking-[0.2em] text-stone-500">
              <span className="relative flex h-2 w-2">
                <span className="absolute h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              live right now · Open-Meteo (CAMS)
            </div>
            <Marquee speed={45}>
              {chips.map((c) => (
                <LiveChip key={c.city} d={c} />
              ))}
            </Marquee>
          </>
        ) : feedState === "unavailable" ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] px-6 py-5 text-sm text-amber-200">
            <p className="flex items-center gap-2 text-center">
              <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Live feed unreachable — no readings are shown rather than estimated ones.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="border-amber-500/40 text-amber-200 hover:bg-amber-500/10"
              onClick={() => { setFeedState("loading"); setChips([]); loadFeed(); }}
            >
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
              Retry live feed
            </Button>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-xs text-stone-500">
            <Wind className="h-4 w-4 animate-pulse" aria-hidden="true" />
            <ShinyText>Connecting to the live air-quality feed…</ShinyText>
          </div>
        )}
      </div>
    </section>
  );
}
