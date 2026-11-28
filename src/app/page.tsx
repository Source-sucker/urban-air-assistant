import Link from "next/link";
import {
  Wind,
  Clock,
  Home as HomeIcon,
  Recycle,
  Users,
  ShieldCheck,
  Github,
  ArrowRight,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const MODULES = [
  {
    icon: Wind,
    title: "My Air Now",
    description:
      "Live AQI for your location, the active GRAP stage and its practical measures, with data provenance and timestamps on every reading.",
  },
  {
    icon: Clock,
    title: "Day Planner",
    description:
      "Hour-by-hour windows for school runs, commutes, exercise and errands - shifted into the cleanest realistic window of the day.",
  },
  {
    icon: HomeIcon,
    title: "Indoor Air Hacks",
    description:
      "Ranked indoor actions for your home type, led by the DIY box-fan filter, each with an estimated PM2.5 reduction and cost.",
  },
  {
    icon: Recycle,
    title: "Sustainable Swaps",
    description:
      "Commute, heating and waste-burning alternatives converted into kilograms of CO2 and micrograms of PM2.5 avoided.",
  },
  {
    icon: Users,
    title: "Impact Ledger & Family Card",
    description:
      "A weekly summary of exposure avoided, exportable as a shareable checklist card for families and communities.",
  },
];

const PRINCIPLES = [
  "A deterministic engine computes every number: AQI bands, GRAP stage, safest hours, filter gains, emissions avoided.",
  "Gemini receives only verified structured data and explains it - it never invents a figure.",
  "A number lock mechanically strips any model output containing figures absent from the verified payload.",
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2" aria-label="AirMitra">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
              <Wind className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight">AirMitra</span>
            <Badge variant="secondary" className="ml-2 hidden sm:inline-flex">
              Challenge 06
            </Badge>
          </div>
          <nav aria-label="Repository">
            <Button variant="ghost" size="sm" asChild>
              <Link
                href="https://github.com/Source-sucker/urban-air-assistant"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Github className="mr-2 h-4 w-4" aria-hidden="true" />
                Repository
              </Link>
            </Button>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6">
        <section className="py-12 sm:py-16" aria-labelledby="hero-title">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-emerald-700 text-white hover:bg-emerald-700">
              PromptWars Virtual - Main Challenge 06
            </Badge>
            <Badge variant="outline">Deadline: 29 Nov 2026, 11:59 PM IST</Badge>
          </div>
          <h1
            id="hero-title"
            className="mt-6 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl"
          >
            Breathe smarter through the smog season.
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            AirMitra is a GenAI-powered assistant that helps families and communities
            navigate severe winter smog and urban air pollution: low-emission daily
            routines, indoor air-quality hacks and sustainable alternatives, tailored to
            location and lifestyle, with the direct impact of every choice spelled out in
            numbers.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="bg-emerald-700 text-white hover:bg-emerald-800">
              <Link href="#modules">
                Explore the five modules
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="#principles">How it stays honest</Link>
            </Button>
          </div>
        </section>

        <section id="modules" className="scroll-mt-20 pb-4" aria-labelledby="modules-title">
          <h2 id="modules-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
            Five modules, one problem statement
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every clause of the problem statement maps to an observable feature. Landing
            phase by phase through 29 November.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <Card key={m.title} className="h-full">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-100 text-emerald-800">
                      <m.icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <CardTitle className="text-base">{m.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed">
                    {m.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
            <Card className="h-full border-emerald-200 bg-emerald-50/60">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-700 text-white">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <CardTitle className="text-base">Status</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  Phase 0 scaffold is live. The data cascade, impact engine, Gemini
                  explanation layer and planner land in the next phases before the
                  deadline.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="principles" className="scroll-mt-20 py-12" aria-labelledby="principles-title">
          <h2 id="principles-title" className="text-xl font-semibold tracking-tight sm:text-2xl">
            Code decides, Gemini explains
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Air quality advice fails when the model invents the facts. AirMitra inverts
            the trust model with three commitments:
          </p>
          <ul className="mt-6 max-w-3xl space-y-3">
            {PRINCIPLES.map((p) => (
              <li key={p} className="flex items-start gap-3 text-sm leading-relaxed sm:text-base">
                <ShieldCheck
                  className="mt-1 h-4 w-4 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className="border-t bg-muted/40">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-center text-xs text-muted-foreground sm:flex-row sm:px-6 sm:text-left">
          <p>
            AirMitra - built for PromptWars Virtual (Google for Developers x Hack2skill),
            with Google Antigravity and Gemini.
          </p>
          <p>Air-quality data will always carry its source and timestamp.</p>
        </div>
      </footer>
    </div>
  );
}
