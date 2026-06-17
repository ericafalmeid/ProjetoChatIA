import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FolderIcon,
  FolderOpenIcon,
  ClockIcon,
  UserCircleIcon,
  PlusIcon,
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  PaintBrushIcon,
} from "@heroicons/react/24/outline";
import { useProjects } from "../../context/ProjectContext";
import { useAuth } from "../../context/AuthContext";
import { NewProjectModal } from "./ProjectModal";

const mockHistory = [
  { id: "hist-1", title: "Uploaded photo_01.jpg" },
  { id: "hist-2", title: "Processed photo_02.jpg" },
  { id: "hist-3", title: "Failed processing photo_03.jpg" },
];

export function ProjectSidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { projects, isLoading } = useProjects();
  const { user, logout } = useAuth();
  const [projectsOpen, setProjectsOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  function isActive(path: string) {
    return location.pathname === path;
  }

  function handleProjectCreated(projectId: string) {
    navigate(`/project/${projectId}`);
  }

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((n: string) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "?";

  return (
    <>
      <aside
        className="flex w-64 flex-col text-white bg-cover bg-center relative overflow-hidden"
        style={{ backgroundImage: "url('/sidebar-bg.png')" }}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_82%_72%,rgba(132,57,255,0.46),transparent_30%),linear-gradient(90deg,rgba(10,20,42,0.98),rgba(16,18,48,0.82))]" />

        <div className="relative z-10 flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center space-x-2 h-20 border-b border-white/10 px-6">
            <img
              src="/logo.svg"
              alt="PixPro Logo"
              className="h-8 w-8 object-contain"
              onError={(event) => {
                event.currentTarget.src = "/favicon.svg";
              }}
            />
            <h1 className="text-xl font-bold text-white">PixPro AI</h1>
          </div>

          {/* Navegação */}
          <nav className="flex-1 px-6 py-4 space-y-4 text-white/80 overflow-y-auto">
            {/* Projects */}
            <div>
              <button
                onClick={() => setProjectsOpen(!projectsOpen)}
                className="w-full flex items-center justify-between text-base font-medium hover:text-violet-400 transition"
              >
                <span className="flex items-center space-x-2">
                  <FolderIcon className="h-5 w-5" />
                  <span>My Projects</span>
                </span>
                {projectsOpen ? (
                  <ChevronUpIcon className="h-4 w-4" />
                ) : (
                  <ChevronDownIcon className="h-4 w-4" />
                )}
              </button>

              {projectsOpen && (
                <ul className="mt-3 space-y-2 pl-6">
                  {isLoading && (
                    <li className="text-xs text-white/30 animate-pulse">
                      Loading projects…
                    </li>
                  )}

                  {!isLoading && projects.length === 0 && (
                    <li className="text-xs text-white/30">No projects yet.</li>
                  )}

                  {!isLoading &&
                    projects.map((project) => (
                      <li key={project.id}>
                        <Link
                          to={`/project/${project.id}`}
                          className={`flex items-center space-x-2 text-sm transition ${
                            isActive(`/project/${project.id}`)
                              ? "text-violet-400 font-semibold"
                              : "hover:text-violet-300"
                          }`}
                        >
                          <FolderOpenIcon className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">{project.name}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              )}
            </div>

            {/* AI Prompt */}
            <Link
              to="/ai-prompt"
              className={`flex items-center space-x-2 text-sm font-semibold transition ${
                isActive("/ai-prompt") ? "text-violet-400" : "hover:text-violet-300"
              }`}
            >
              <PaintBrushIcon className="h-5 w-5" />
              <span>AI Prompt</span>
            </Link>

            {/* History */}
            <div>
              <button
                onClick={() => setHistoryOpen(!historyOpen)}
                className="w-full flex items-center justify-between text-base font-medium hover:text-violet-400 transition"
              >
                <span className="flex items-center space-x-2">
                  <ClockIcon className="h-5 w-5" />
                  <span>History</span>
                </span>
                {historyOpen ? (
                  <ChevronUpIcon className="h-4 w-4" />
                ) : (
                  <ChevronDownIcon className="h-4 w-4" />
                )}
              </button>

              {historyOpen && (
                <ul className="mt-3 space-y-2 pl-6">
                  {mockHistory.map((item) => (
                    <li key={item.id}>
                      <Link
                        to={`/history/${item.id}`}
                        className={`block text-sm transition ${
                          isActive(`/history/${item.id}`)
                            ? "text-violet-400 font-semibold"
                            : "hover:text-violet-300"
                        }`}
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Profile */}
            <Link
              to="/profile"
              className={`flex items-center space-x-2 text-sm font-semibold transition ${
                isActive("/profile") ? "text-violet-400" : "hover:text-violet-300"
              }`}
            >
              <UserCircleIcon className="h-5 w-5" />
              <span>Profile</span>
            </Link>

            {/* Botão Novo Projeto */}
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-8 w-full flex items-center justify-center space-x-2 rounded-lg bg-violet-600 py-2 font-bold hover:bg-violet-700 transition"
            >
              <PlusIcon className="h-5 w-5 text-white" />
              <span>New Project</span>
            </button>
          </nav>

          {/* Bottom section */}
          <div className="px-6 py-4 border-t border-white/10">
            <div className="mt-6 flex items-center space-x-3 text-sm text-white/80">
              <div className="bg-violet-600 text-white rounded-full w-8 h-8 flex items-center justify-center font-bold flex-shrink-0">
                {userInitials}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-white truncate">
                  {user?.name ?? "User"}
                </p>
                <p className="truncate">{user?.email ?? ""}</p>
              </div>
            </div>

            <button
              onClick={logout}
              className="mt-4 flex items-center space-x-2 text-sm font-bold text-violet-400 hover:text-violet-300 transition"
            >
              <ArrowRightOnRectangleIcon className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      <NewProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleProjectCreated}
      />
    </>
  );
}