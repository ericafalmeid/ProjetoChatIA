import { useState } from "react";
import type { InputHTMLAttributes } from "react";
import { AuthInput } from "./AuthInput";
import { EyeIcon, LockIcon } from "./icons";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string;
  error?: string;
};

export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <AuthInput
        {...props}
        type={visible ? "text" : "password"}
        icon={<LockIcon />}
      />

      <button
        className="absolute bottom-3.5 right-3 flex h-7 w-7 items-center justify-center border-0 bg-transparent text-slate-400 transition hover:text-violet-600 [&>svg]:h-4.5 [&>svg]:w-4.5 [&>svg]:fill-none [&>svg]:stroke-current [&>svg]:stroke-2"
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
      >
        <EyeIcon />
      </button>
    </div>
  );
}