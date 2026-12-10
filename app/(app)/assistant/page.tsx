import Link from "next/link";
import { Sparkles } from "lucide-react";
import { AiFoodAssistant } from "@/components/ai-food-assistant";
import { todayStr } from "@/lib/dates";

export const metadata = { title: "AI Assistant · AETHR" };

export default function AssistantPage() {
  return (
    <>
      <Link href="/coach/nutrition" className="mb-6 flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-accent">
        <Sparkles size={22} className="text-accent" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">Nutrition Coach</span>
          <span className="mt-1 block text-sm text-muted">Ask nutrition questions and get balanced meal ideas.</span>
        </span>
        <span className="text-sm text-accent">Open</span>
      </Link>
      <AiFoodAssistant date={todayStr()} />
    </>
  );
}
