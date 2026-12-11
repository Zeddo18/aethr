import Link from "next/link";
import { Apple, Dumbbell, Footprints, Moon, ChartNoAxesCombined, Sparkles, ArrowUpRight } from "lucide-react";

export const metadata = { title: "AI Coaches · AETHR" };

const COACHES = [
  {
    title: "Nutrition Coach",
    description: "Nutrition education, balanced meal ideas and food choices.",
    href: "/coach/nutrition",
    icon: Apple,
    detail: "Food and meal guidance",
  },
  {
    title: "Workout Coach",
    description: "Strength training, exercise technique and workout planning.",
    href: "/coach/workout",
    icon: Dumbbell,
    detail: "Strength and gym guidance",
  },
  {
    title: "Run Coach",
    description: "Running, walking, pacing, warm-ups and training consistency.",
    href: "/coach/run",
    icon: Footprints,
    detail: "Running and movement",
  },
  {
    title: "Recovery Coach",
    description: "Sleep habits, rest routines and sustainable recovery.",
    href: "/coach/recovery",
    icon: Moon,
    detail: "Rest and recovery",
  },
  {
    title: "Progress Coach",
    description: "Reflect on habits and trends across your logged activity.",
    href: "/coach/progress",
    icon: ChartNoAxesCombined,
    detail: "Habits and consistency",
  },
];

export default function CoachHubPage() {
  return (
    <section>
      <div className="mb-7 flex items-start gap-3">
        <div className="rounded-2xl border border-line bg-surface p-3 text-accent">
          <Sparkles size={24} aria-hidden />
        </div>
        <div>
          <p className="text-sm text-muted">AETHR AI</p>
          <h1 className="font-display text-3xl font-semibold tracking-tight">Your coaches</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            Choose a coach for focused guidance across nutrition, training, running, recovery and progress.
          </p>
        </div>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {COACHES.map(({ title, description, href, icon: Icon, detail }) => (
          <li key={href}>
            <Link
              href={href}
              className="group flex h-full min-h-36 items-start gap-4 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="rounded-xl bg-paper p-3 text-accent">
                <Icon size={22} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="mt-1 block text-xs text-muted">{detail}</span>
                <span className="mt-3 block text-sm leading-5 text-muted">{description}</span>
              </span>
              <ArrowUpRight size={18} className="shrink-0 text-muted transition-colors group-hover:text-accent" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 rounded-xl border border-line px-4 py-3 text-xs leading-5 text-muted">
        Your choice to share diary or activity context is optional and controlled separately inside each coach. AETHR does not save coach chat history. AI guidance is educational and is not a substitute for medical care.
      </p>
    </section>
  );
}
