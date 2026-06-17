import { CloudUpload, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import computerImage from "../../assets/computador.png";
import serverInfraImage from "../../assets/Server Infra.png";
import { FeatureCard } from "../../components/Home/FeatureCard";
import { Header } from "../../components/Layout/Header/Header";
import { Footer } from "../../components/Layout/Footer/Footer";
import { useAuth } from "../../context/AuthContext";

function Home() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  function handleProtectedAction() {
    if (isAuthenticated) {
      navigate("/project");
      return;
    }

    navigate("/login", {
      state: {
        redirectTo: "/project",
      },
    });
  }

  return (
    <main className="min-h-dvh bg-white text-slate-950">
      <Header />

      <section className="mx-auto grid w-full max-w-7xl grid-cols-1 items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-20">
        <div>
          <h1 className="max-w-xl text-4xl font-extrabold leading-tight tracking-tight text-slate-950 sm:text-5xl">
            Transform your images with the power of{" "}
            <span className="text-violet-600">AI</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-7 text-slate-600">
            The definitive platform for intelligent processing. Automate complex
            workflows, improve visual quality, and scale your production with
            PixPro AI technology.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              className="rounded-lg bg-violet-600 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-violet-600/25 transition hover:-translate-y-0.5 hover:bg-violet-700"
              type="button"
              onClick={handleProtectedAction}
            >
              Get Started
            </button>

            <button
              className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-800 transition hover:border-violet-300 hover:text-violet-600"
              type="button"
              onClick={handleProtectedAction}
            >
              Learn More
            </button>
          </div>
        </div>

        <div className="relative">
          <div className="absolute -inset-4 rounded-3xl bg-violet-500/10 blur-2xl" />

          <img
            className="relative h-auto w-full rounded-2xl object-cover shadow-2xl shadow-slate-950/15"
            src={computerImage}
            alt="PixPro AI dashboard"
          />
        </div>
      </section>

      <section id="features" className="bg-[#eef3ff] px-5 py-20">
        <div className="mx-auto w-full max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-950">
              Boost your productivity
            </h2>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              Cutting-edge technology for every stage of your creative process.
            </p>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <FeatureCard
                title="Mass upload"
                description="Upload thousands of images simultaneously with our ultra-fast ingestion engine, optimized for large data volumes."
                tag="Industrial efficiency"
                icon={<CloudUpload size={18} />}
              />
            </div>

            <div className="lg:col-span-3">
              <FeatureCard
                title="Automated processing"
                description="AI trained to recognize patterns and apply dynamic adjustments without human intervention."
                icon={<Sparkles size={18} />}
              />
            </div>

            <div className="lg:col-span-3">
              <FeatureCard
                title="Real-time Feedback"
                description="Track every processing stage with real-time notifications directly on your dashboard."
                icon={<ShieldCheck size={18} />}
                variant="highlight"
                onAction={handleProtectedAction}
              />
            </div>

            <div className="lg:col-span-3">
              <FeatureCard
                title="Secure download"
                description="End-to-end encryption to ensure your digital assets are always protected."
                icon={<LockKeyhole size={18} />}
              />
            </div>

            <div className="overflow-hidden rounded-2xl lg:col-span-9">
              <div className="relative h-full min-h-60">
                <img
                  className="h-full min-h-60 w-full object-cover"
                  src={serverInfraImage}
                  alt="Server infrastructure"
                />

                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(11, 28, 48, 0.8) 0%, rgba(11, 28, 48, 0) 100%)",
                  }}
                />

                <div className="absolute bottom-8 left-8 max-w-md text-white">
                  <p className="mb-2 text-xl font-bold uppercase tracking-widest text-white/70">
                    Infrastructure
                  </p>

                  <h3 className="text-lg font-extrabold">
                    Enterprise Scalability
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-white/80">
                    Ready to process millions of images daily with 99.95%
                    stability.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="pricing" className="px-5 py-20">
        <div className="mx-auto flex min-h-72 w-full max-w-4xl flex-col items-center justify-center rounded-3xl bg-[radial-gradient(circle_at_center,rgba(113,42,226,0.45),transparent_35%),linear-gradient(135deg,#131B2E,#070B18)] px-8 py-14 text-center text-white shadow-2xl shadow-slate-950/20">
          <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            Ready to elevate your visual production?
          </h2>

          <p className="mt-4 max-w-xl text-sm leading-6 text-white/60">
            Join thousands of companies that have already optimized their
            workflows with PixPro AI.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <button
              className="rounded-lg bg-white px-6 py-3 text-sm font-bold text-slate-950 transition hover:bg-violet-50"
              type="button"
              onClick={handleProtectedAction}
            >
              Try for Free
            </button>

            <button
              className="rounded-lg border border-white/20 bg-transparent px-6 py-3 text-sm font-bold text-white transition hover:bg-white/10"
              type="button"
              onClick={handleProtectedAction}
            >
              Talk to an Expert
            </button>
          </div>
        </div>
      </section>

      <section
        id="about"
        className="border-t border-slate-100 bg-slate-50 px-5 py-10"
      >
        <Footer className="mx-auto max-w-7xl justify-between" />
      </section>
    </main>
  );
}

export default Home;