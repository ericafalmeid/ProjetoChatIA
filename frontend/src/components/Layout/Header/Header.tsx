import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bell, Settings } from "lucide-react";
import { useAuth } from "../../../context/AuthContext";

const navItems = [
  {
    label: "Home",
    href: "/",
  },
  {
    label: "Features",
    href: "#features",
  },
  {
    label: "Pricing",
    href: "#pricing",
  },
  {
    label: "About",
    href: "#about",
  },
];

export function Header() {
  const navigate = useNavigate();
  const { isAuthenticated, logout } = useAuth();

  function handleAnchorClick(href: string) {
    const element = document.querySelector(href);

    if (!element) {
      return;
    }

    element.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  }

  function handleSignOut() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-12 w-full max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-sm font-extrabold text-slate-950 no-underline"
          >
            <img
              className="h-7 w-7 object-contain"
              src="/logo.svg"
              alt="PixPro"
              onError={(event) => {
                event.currentTarget.src = "/favicon.svg";
              }}
            />

            <span>PixPro</span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex">
            {navItems.map((item) =>
              item.href.startsWith("#") ? (
                <button
                  key={item.href}
                  type="button"
                  onClick={() => handleAnchorClick(item.href)}
                  className="border-0 bg-transparent p-0 text-xs font-medium text-slate-600 transition hover:text-violet-600"
                >
                  {item.label}
                </button>
              ) : (
                <NavLink
                  key={item.href}
                  to={item.href}
                  className={({ isActive }) =>
                    [
                      "text-xs font-medium no-underline transition hover:text-violet-600",
                      isActive
                        ? "border-b border-violet-600 text-violet-600"
                        : "text-slate-600",
                    ].join(" ")
                  }
                >
                  {item.label}
                </NavLink>
              ),
            )}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <button
            className="flex h-7 w-7 items-center justify-center rounded-full border-0 bg-transparent text-slate-600 transition hover:bg-slate-100 hover:text-violet-600"
            type="button"
            aria-label="Notifications"
          >
            <Bell size={16} />
          </button>

          <button
            className="flex h-7 w-7 items-center justify-center rounded-full border-0 bg-transparent text-slate-600 transition hover:bg-slate-100 hover:text-violet-600"
            type="button"
            aria-label="Settings"
          >
            <Settings size={16} />
          </button>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-md border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-slate-700 shadow-sm transition hover:border-violet-200 hover:text-violet-600"
            >
              Sign Out
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-violet-600 px-5 py-2 text-xs font-bold text-white no-underline shadow-sm shadow-violet-600/20 transition hover:bg-violet-700"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}