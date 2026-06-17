import type { ReactNode } from "react";
import bannerImage from "../../assets/image.png";

type AuthLayoutProps = {
  children: ReactNode;
  variant: "login" | "register";
};

export function AuthLayout({ children, variant }: AuthLayoutProps) {
  const isRegister = variant === "register";

  return (
    <main className="grid min-h-dvh grid-cols-1 bg-slate-50 text-slate-950 lg:grid-cols-[minmax(360px,1fr)_minmax(420px,1fr)]">
      <section
        className="relative hidden min-h-dvh overflow-hidden bg-cover bg-center lg:block"
        style={{ backgroundImage: `url(${bannerImage})` }}
        aria-label="PixPro AI"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_72%,rgba(132,57,255,0.46),transparent_30%),linear-gradient(90deg,rgba(10,20,42,0.98),rgba(16,18,48,0.82))]" />

        <div className="relative z-10 flex min-h-dvh flex-col px-10 py-9 xl:px-14 xl:py-12">
          <a
            className="inline-flex w-max items-center gap-2.5 text-sm font-extrabold text-white no-underline"
            href="/login"
            aria-label="PixPro"
          >
            <img
              className="h-8 w-8 object-contain"
              src="/logo.svg"
              alt="PixPro"
              onError={(event) => {
                event.currentTarget.src = "/logo.svg";
              }}
            />
            <span>PixPro</span>
          </a>

          <div className="my-auto max-w-xl">
            <h1 className="mb-5 text-4xl font-extrabold leading-none tracking-tight text-white xl:text-5xl">
              {isRegister ? "Welcome to PixPro" : "Welcome Back"}
            </h1>

            <p className="max-w-lg text-sm leading-7 text-white/70">
              {isRegister
                ? "The ultimate visual intelligence platform. Process, analyze, and scale your projects with the power of corporate AI."
                : "Access the world's most advanced AI image processing suite. Elevate your enterprise visual intelligence with structured precision."}
            </p>

            {isRegister ? (
              <div className="mt-9 inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-bold text-white backdrop-blur-xl">
                <span>✺</span>
                Smart Visual Intelligence
              </div>
            ) : (
              <div className="mt-9 inline-flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs font-bold text-white backdrop-blur-xl">
                <span>✺</span>
                Enterprise Grade Security
              </div>
            )}
          </div>

          {!isRegister && (
            <div className="mt-auto">
              <span className="mb-4 block h-0.5 w-20 bg-violet-600" />
              <p className="m-0 text-xs text-white/45">
                “Precision is the soul of intelligence.” — PixPro AI Systems
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="flex min-h-dvh items-center justify-center bg-[#fafbff] px-5 py-9 sm:px-8 lg:px-12 xl:px-18">
        {children}
      </section>
    </main>
  );
}