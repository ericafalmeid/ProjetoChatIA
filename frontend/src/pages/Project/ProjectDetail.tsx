import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { PencilIcon, ArrowLeftIcon } from "@heroicons/react/24/outline";
import { toast } from "react-toastify";
import { ProjectLayout } from "../../components/Project/ProjectLayout";
import { ProjectPreview } from "../../components/Project/ProjectPreview";
import {
  ProjectActivity,
  realtimeToActivityEvent,
  type ActivityEvent,
} from "../../components/Project/ProjectActivity";
import { ProjectImageUploadForm } from "../../components/Project/ProjectImageUploadForm";
import { ProjectFilters } from "../../components/Project/ProjectFilters";
import type { ProcessingOptions } from "../../services/uploadService";
import {
  ProjectAssets,
  type Asset,
} from "../../components/Project/ProjectAssets";
import { EditProjectModal } from "../../components/Project/EditProjectModal";
import { projectService } from "../../services/project/project.service";
import {
  imageService,
  type ProjectImage,
} from "../../services/project/image.service";
import { useAuth } from "../../context/AuthContext";
import type { ProjectWithCounts } from "../../services/project/project.types";
import {
  connectImageStatusSocket,
  type RealtimeImageStatus,
} from "../../services/realtime/imageStatusSocket.service";

type PreviewImage = {
  id: string;
  originalUrl?: string;
  processedUrl?: string;
  fileName?: string;
  status?: "Pending" | "Processing" | "Failed" | "Completed" | null;
};

function formatRealtimeStatus(
  status: RealtimeImageStatus["status"],
): PreviewImage["status"] {
  if (status === "PENDING") {
    return "Pending";
  }

  if (status === "PROCESSING") {
    return "Processing";
  }

  if (status === "COMPLETED") {
    return "Completed";
  }

  if (status === "FAILED") {
    return "Failed";
  }

  return null;
}

function formatImageStatus(
  status: ProjectImage["status"],
): ActivityEvent["status"] {
  const statusMap: Record<ProjectImage["status"], ActivityEvent["status"]> = {
    PENDING: "Pending",
    PROCESSING: "Processing",
    COMPLETED: "Completed",
    FAILED: "Failed",
  };

  return statusMap[status];
}

function imageToActivityEvent(image: ProjectImage): ActivityEvent {
  return {
    id: image.image_id,
    fileName: image.file_name,
    status: formatImageStatus(image.status),
    occurredAt: new Date(image.updated_at ?? image.created_at).toLocaleTimeString(),
    originalUrl: image.original_url,
  };
}

function notifyImageStatus(payload: RealtimeImageStatus) {
  const toastId = `image-status-${payload.imageId}-${payload.status}`;

  if (payload.status === "PENDING") {
    toast.info("Image is waiting to be processed.", {
      toastId,
    });

    return;
  }

  if (payload.status === "PROCESSING") {
    toast.info("Image is being processed.", {
      toastId,
    });

    return;
  }

  if (payload.status === "COMPLETED") {
    toast.success("Image processed successfully.", {
      toastId,
    });

    return;
  }

  if (payload.status === "FAILED") {
    toast.error("Image processing failed.", {
      toastId,
    });
  }
}

function upsertActivityEvent(
  currentEvents: ActivityEvent[],
  nextEvent: ActivityEvent,
) {
  const existingIndex = currentEvents.findIndex(
    (event) => event.id === nextEvent.id,
  );

  if (existingIndex === -1) {
    return [nextEvent, ...currentEvents];
  }

  const updatedEvents = [...currentEvents];
  updatedEvents[existingIndex] = nextEvent;

  return updatedEvents;
}

function getProjectImageTotal(project: ProjectWithCounts) {
  return project.image_count?.total ?? 0;
}

export default function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { token } = useAuth();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectWithCounts | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [assetsVersion, setAssetsVersion] = useState(0);
  const [processingOptions, setProcessingOptions] = useState<ProcessingOptions>(
    {
      preset: "enhance",
      model: "gemini-flash",
      quality: 80,
      creativity: 30,
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [socketError, setSocketError] = useState<string | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState<PreviewImage | null>(null);
  const [activityEvents, setActivityEvents] = useState<ActivityEvent[]>([]);

  const loadProject = useCallback(async () => {
    if (!id || !token) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await projectService.getOne(id, token);
      setProject(response.data);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load project";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [id, token]);

  const loadActivityHistory = useCallback(async () => {
    if (!id || !token) {
      return;
    }

    try {
      const response = await imageService.list(id, token);

      setActivityEvents(
        response.data
          .map(imageToActivityEvent)
          .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load activity history.";

      toast.warning(message, {
        toastId: "activity-history-load-error",
      });
    }
  }, [id, token]);

  useEffect(() => {
    void loadProject();
    void loadActivityHistory();
  }, [loadProject, loadActivityHistory]);

  useEffect(() => {
    if (!id || !token) {
      return;
    }

    return connectImageStatusSocket({
      token,
      onImageStatusUpdated: (payload) => {
        if (payload.projectId !== id) {
          return;
        }

        setSocketError(null);
        setAssetsVersion((current) => current + 1);
        void loadProject();

        setActivityEvents((current) =>
          upsertActivityEvent(current, realtimeToActivityEvent(payload)),
        );

        notifyImageStatus(payload);

        setSelectedImage((current) => {
          if (!current || current.id !== payload.imageId) {
            return current;
          }

          return {
            ...current,
            processedUrl: payload.processedUrl ?? current.processedUrl,
            originalUrl: payload.originalUrl ?? current.originalUrl,
            status: formatRealtimeStatus(payload.status),
          };
        });
      },
      onError: (message) => {
        const toastId = `realtime-connection-${message}`;

        setSocketError(message);

        toast.warning(`Realtime connection issue: ${message}`, {
          toastId,
        });
      },
    });
  }, [id, token, loadProject]);

  function refreshAssetsAndProject() {
    setAssetsVersion((current) => current + 1);
    void loadProject();
    void loadActivityHistory();
  }

  function handleImageSelect(asset: Asset) {
    setSelectedImage({
      id: asset.id,
      originalUrl: asset.originalUrl,
      processedUrl: asset.processedUrl,
      fileName: asset.fileName,
      status: asset.status,
    });
  }

  function handleEditSuccess(updated: {
    name: string;
    category: string | null;
  }) {
    setProject((currentProject) =>
      currentProject ? { ...currentProject, ...updated } : currentProject,
    );
  }

  function handleImageDeleted() {
    setSelectedImage(null);
    refreshAssetsAndProject();
  }

  if (isLoading) {
    return (
      <ProjectLayout>
        <div className="flex h-64 items-center justify-center">
          <p className="animate-pulse text-sm text-slate-400">
            Loading project...
          </p>
        </div>
      </ProjectLayout>
    );
  }

  if (error || !project || !id) {
    return (
      <ProjectLayout>
        <div className="flex h-64 flex-col items-center justify-center text-center">
          <p className="mb-4 font-medium text-red-500">
            {error ?? "Project not found."}
          </p>

          <button
            onClick={() => navigate("/project")}
            className="flex items-center space-x-2 text-sm text-violet-600 transition hover:text-violet-800"
            type="button"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            <span>Back to Projects</span>
          </button>
        </div>
      </ProjectLayout>
    );
  }

  const formattedDate = new Date(project.created_at).toLocaleDateString(
    "en-US",
    {
      month: "long",
      day: "numeric",
      year: "numeric",
    },
  );

  return (
    <>
      <ProjectLayout>
        <section className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row">
          <div className="flex-1 space-y-10">
            <header className="mb-6 flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="mb-1 text-sm text-slate-500">
                  <button
                    onClick={() => navigate("/project")}
                    className="font-medium text-slate-700 transition hover:text-violet-600"
                    type="button"
                  >
                    Projects
                  </button>{" "}
                  &gt;{" "}
                  <span className="font-semibold text-slate-900">
                    {project.name}
                  </span>
                </p>

                <div className="mb-1 flex items-center space-x-2">
                  <h1 className="text-2xl font-bold text-slate-900">
                    {project.name}
                  </h1>

                  <button
                    onClick={() => setIsEditModalOpen(true)}
                    type="button"
                  >
                    <PencilIcon className="h-4 w-4 cursor-pointer text-slate-400 transition hover:text-violet-600" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
                  {project.category && (
                    <div className="flex items-center space-x-1">
                      <span className="font-medium">Category:</span>
                      <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-semibold text-violet-700">
                        {project.category}
                      </span>
                    </div>
                  )}

                  <div>
                    <span className="font-medium">Created:</span>{" "}
                    {formattedDate}
                  </div>

                  <div>
                    <span className="font-medium">Images:</span>{" "}
                    {getProjectImageTotal(project)}
                  </div>
                </div>

                {socketError && (
                  <p className="mt-3 rounded-lg bg-yellow-50 px-3 py-2 text-xs font-medium text-yellow-700">
                    Realtime connection: {socketError}
                  </p>
                )}
              </div>
            </header>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <ProjectImageUploadForm
                projectId={project.id}
                processingOptions={processingOptions}
                onUploadSuccess={refreshAssetsAndProject}
              />

              <ProjectFilters
                processingOptions={processingOptions}
                onProcessingOptionsChange={setProcessingOptions}
              />
            </div>

            <ProjectPreview
              originalUrl={selectedImage?.originalUrl}
              processedUrl={selectedImage?.processedUrl}
              fileName={selectedImage?.fileName}
              status={selectedImage?.status}
            />

            <ProjectAssets
              projectId={project.id}
              reloadKey={assetsVersion}
              onSelectImage={handleImageSelect}
              onDeleted={handleImageDeleted}
            />
          </div>

          <aside className="w-full shrink-0 lg:w-80">
            <ProjectActivity events={activityEvents} />
          </aside>
        </section>
      </ProjectLayout>

      <EditProjectModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        projectId={project.id}
        initialName={project.name}
        initialCategory={project.category ?? null}
        onSuccess={handleEditSuccess}
      />
    </>
  );
}
