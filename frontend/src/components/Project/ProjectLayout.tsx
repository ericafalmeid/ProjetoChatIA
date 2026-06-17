import { Footer } from "../Layout/Footer/Footer";
import { ProjectSidebar } from "./ProjectSidebar";

export function ProjectLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-950">
      <ProjectSidebar />
      <main className="flex-1 flex flex-col">
        <div className="flex-1 p-10">{children}</div>
        <Footer className="border-t border-slate-200 bg-white px-5 py-8" />
      </main>
    </div>
  );
}
