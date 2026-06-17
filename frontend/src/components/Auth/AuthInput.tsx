import type { InputHTMLAttributes, ReactNode } from "react";

type AuthInputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: ReactNode;
  error?: string;
};

export function AuthInput({ label, icon, error, id, ...props }: AuthInputProps) {
  const inputId = id ?? props.name;

  return (
    <label className="flex flex-col gap-2" htmlFor={inputId}>
      <span className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
        {label}
      </span>

      <span
        className={[
          "relative flex min-h-13 items-center rounded-xl border bg-white transition",
          "focus-within:border-violet-500 focus-within:ring-4 focus-within:ring-violet-500/10",
          error ? "border-red-500" : "border-slate-300",
        ].join(" ")}
      >
        <span className="flex w-12 justify-center text-slate-400 [&>svg]:h-4.5 [&>svg]:w-4.5 [&>svg]:fill-none [&>svg]:stroke-current [&>svg]:stroke-2">
          {icon}
        </span>

        <input
          id={inputId}
          className="w-full border-0 bg-transparent pr-4 text-sm text-slate-950 outline-none placeholder:text-slate-400"
          {...props}
        />
      </span>

      {error && <small className="text-xs font-bold text-red-600">{error}</small>}
    </label>
  );
}