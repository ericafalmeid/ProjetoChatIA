import { useState, useRef, useEffect } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { useProjects } from "../../context/ProjectContext";

const CATEGORIES = [
  "Social Media",
  "Product Images",
  "Photography",
  "Marketing",
  "E-commerce",
  "Other",
];

type Props = {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  initialName: string;
  initialCategory: string | null;
  onSuccess?: (updated: { name: string; category: string | null }) => void;
};

export function EditProjectModal({
  isOpen,
  onClose,
  projectId,
  initialName,
  initialCategory,
  onSuccess,
}: Props) {
  const { updateProject } = useProjects();
  const [name, setName] = useState(initialName);
  const [category, setCategory] = useState(initialCategory ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setCategory(initialCategory ?? "");
      setError(null);
      setTimeout(() => nameInputRef.current?.focus(), 50);
    }
  }, [isOpen, initialName, initialCategory]);

  async function handleSubmit() {
    if (!name.trim()) {
      setError("Project name is required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      await updateProject(projectId, {
        name: name.trim(),
        category: category || null,
      });
      onSuccess?.({ name: name.trim(), category: category || null });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update project");
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") handleSubmit();
    if (e.key === "Escape") onClose();
  }

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(10,20,42,0.72)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="relative w-full max-w-md rounded-2xl shadow-2xl overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, rgba(16,18,48,0.98) 0%, rgba(30,20,60,0.98) 100%)",
          border: "1px solid rgba(132,57,255,0.25)",
        }}
        onKeyDown={handleKeyDown}
      >
        {/* Top accent line */}
        <div
          className="h-1 w-full"
          style={{ background: "linear-gradient(90deg, #7c3aed, #a855f7, #6d28d9)" }}
        />

        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-4">
          <div>
            <h2 className="text-lg font-bold text-white">Edit Project</h2>
            <p className="text-xs text-white/50 mt-0.5">
              Update your project details
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-white/40 hover:text-white hover:bg-white/10 transition"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 pb-6 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5 uppercase tracking-wider">
              Project Name <span className="text-violet-400">*</span>
            </label>
            <input
              ref={nameInputRef}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Instagram Campaign"
              className="w-full rounded-lg px-4 py-2.5 text-sm text-white placeholder-white/30 outline-none transition"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(132,57,255,0.3)",
              }}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "rgba(167,139,250,0.7)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "rgba(132,57,255,0.3)")
              }
            />
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-semibold text-white/60 mb-1.5 uppercase tracking-wider">
              Category{" "}
              <span className="text-white/30 font-normal normal-case">
                (optional)
              </span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg px-4 py-2.5 text-sm text-white outline-none transition appearance-none cursor-pointer"
              style={{
                background: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(132,57,255,0.3)",
              }}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "rgba(167,139,250,0.7)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "rgba(132,57,255,0.3)")
              }
            >
              <option value="" style={{ background: "#1e143c" }}>
                Select a category…
              </option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} style={{ background: "#1e143c" }}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Error */}
          {error && (
            <p className="text-xs text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="flex items-center gap-3 pt-1">
            <button
              onClick={onClose}
              className="flex-1 rounded-lg py-2.5 text-sm font-semibold text-white/60 hover:text-white hover:bg-white/10 transition"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="flex-1 rounded-lg py-2.5 text-sm font-bold text-white transition disabled:opacity-60 disabled:cursor-not-allowed"
              style={{
                background: isSubmitting
                  ? "rgba(109,40,217,0.6)"
                  : "linear-gradient(135deg, #7c3aed, #6d28d9)",
              }}
            >
              {isSubmitting ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle
                      className="opacity-25"
                      cx="12" cy="12" r="10"
                      stroke="currentColor" strokeWidth="4"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8v8z"
                    />
                  </svg>
                  Saving…
                </span>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}