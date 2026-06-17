import type { ReactNode } from "react";

type FeatureCardProps = {
  title: string;
  description: string;
  tag?: string;
  icon: ReactNode;
  variant?: "default" | "highlight";
  onAction?: () => void;
};

export function FeatureCard({
  title,
  description,
  tag,
  icon,
  variant = "default",
  onAction,
}: FeatureCardProps) {
  const isHighlight = variant === "highlight";

  return (
    <article
      className={[
        "rounded-2xl p-7 shadow-sm transition hover:-translate-y-1",
        isHighlight
          ? "bg-violet-600 text-white shadow-violet-600/25"
          : "border border-slate-100 bg-white text-slate-950",
      ].join(" ")}
    >
      <div
        className={[
          "mb-8 flex h-10 w-10 items-center justify-center rounded-xl",
          isHighlight
            ? "bg-white/15 text-white"
            : "bg-violet-50 text-violet-600",
        ].join(" ")}
      >
        {icon}
      </div>

      <h3 className="mb-3 text-lg font-extrabold tracking-tight">{title}</h3>

      <p
        className={[
          "text-sm leading-6",
          isHighlight ? "text-white/80" : "text-slate-500",
        ].join(" ")}
      >
        {description}
      </p>

      {tag && (
        <div className="mt-8 flex items-center justify-between">
          <span
            className={[
              "text-xs font-bold",
              isHighlight ? "text-white" : "text-violet-600",
            ].join(" ")}
          >
            {tag}
          </span>

          {!isHighlight && <span className="text-slate-400">↗</span>}
        </div>
      )}

      {onAction && (
        <button
          className="mt-8 w-full rounded-lg bg-white px-4 py-3 text-sm font-bold text-violet-600 transition hover:bg-violet-50"
          type="button"
          onClick={onAction}
        >
          Configure Alerts
        </button>
      )}
    </article>
  );
}