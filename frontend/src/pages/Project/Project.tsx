import { Link } from "react-router-dom";
import { FolderOpenIcon } from "@heroicons/react/24/outline";
import { ProjectLayout } from "../../components/Project/ProjectLayout";
import { useProjects } from "../../context/ProjectContext";

export default function Project() {
  const { projects, isLoading } = useProjects();

  return (
    <ProjectLayout>
      <section className="max-w-7xl mx-auto">
        <header className="border-b border-slate-200 pb-4 mb-8">
          <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
          <p className="text-sm text-slate-500 mt-1">
            Select a project to view details or create a new one.
          </p>
        </header>

        {isLoading && (
          <p className="text-slate-400 text-sm animate-pulse">Loading projects…</p>
        )}

        {!isLoading && projects.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <FolderOpenIcon className="h-12 w-12 text-slate-300 mb-4" />
            <p className="text-slate-500 font-medium">No projects yet.</p>
            <p className="text-slate-400 text-sm mt-1">
              Use the sidebar to create your first project.
            </p>
          </div>
        )}

        {!isLoading && projects.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <Link
                key={project.id}
                to={`/project/${project.id}`}
                className="group block rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md hover:border-violet-300 transition"
              >
                <div className="flex items-center space-x-3 mb-4">
                  <div className="bg-violet-100 rounded-lg p-2">
                    <FolderOpenIcon className="h-5 w-5 text-violet-600" />
                  </div>
                  <h2 className="font-semibold text-slate-900 truncate group-hover:text-violet-700 transition">
                    {project.name}
                  </h2>
                </div>

                <div className="space-y-1 text-sm text-slate-500">
                  {project.category && (
                    <p>
                      <span className="font-medium text-slate-700">Category:</span>{" "}
                      <span className="bg-violet-100 text-violet-700 font-semibold px-2 py-0.5 rounded-full text-xs">
                        {project.category}
                      </span>
                    </p>
                  )}
                  <p>
                    <span className="font-medium text-slate-700">Created:</span>{" "}
                    {new Date(project.created_at).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </ProjectLayout>
  );
}