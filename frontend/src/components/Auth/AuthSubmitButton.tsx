type AuthSubmitButtonProps = {
  children: string;
  isLoading: boolean;
};

export function AuthSubmitButton({
  children,
  isLoading,
}: AuthSubmitButtonProps) {
  return (
    <button
      className={[
        "mt-1 min-h-13 rounded-lg border-0 bg-gradient-to-r from-violet-500 to-violet-700",
        "font-extrabold text-white shadow-lg shadow-violet-700/25 transition",
        "hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0",
      ].join(" ")}
      type="submit"
      disabled={isLoading}
    >
      {isLoading ? "Please wait..." : children}
    </button>
  );
}