import Link from "next/link";
import { PROGRAM_DESCRIPTIONS, PROGRAM_VISUAL, PROGRAM_VISUAL_FALLBACK } from "@/lib/programMeta";

export default function ProgramCard({
  id,
  label,
  description,
}: {
  id: string;
  label: string;
  description: string | null;
}) {
  const visual = PROGRAM_VISUAL[id] ?? PROGRAM_VISUAL_FALLBACK;
  return (
    <Link
      href={`/perfiles/${id}`}
      className={`flex h-32 flex-col justify-between rounded-xl bg-gradient-to-tl p-4 shadow-sm transition hover:shadow-md ${visual.gradient} ${visual.gradientText}`}
    >
      <span className="text-lg font-bold tracking-wide">{label}</span>
      <span className={`text-xs ${visual.gradientTextMuted}`}>
        {description ?? PROGRAM_DESCRIPTIONS[id] ?? "—"}
      </span>
    </Link>
  );
}
