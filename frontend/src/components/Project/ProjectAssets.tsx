import { useCallback, useEffect, useState } from "react";
import {
  Squares2X2Icon,
  Bars3Icon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import {
  imageService,
  type ProjectImage,
} from "../../services/project/image.service";
import { useAuth } from "../../context/AuthContext";

export type AssetStatus = "Pending" | "Processing" | "Failed" | "Completed";

export type Asset = {
  id: string;
  fileName: string;
  imageUrl: string;
  originalUrl: string;
  processedUrl?: string;
  status: AssetStatus;
};

type ProjectAssetsProps = {
  projectId: string;
  reloadKey?: number;
  onSelectImage?: (asset: Asset) => void;
  onDeleted?: () => void;
};

function formatStatus(status: ProjectImage["status"]): AssetStatus {
  const statusMap: Record<ProjectImage["status"], AssetStatus> = {
    PENDING: "Pending",
    PROCESSING: "Processing",
    FAILED: "Failed",
    COMPLETED: "Completed",
  };

  return statusMap[status];
}

function mapImageToAsset(image: ProjectImage): Asset {
  return {
    id: image.image_id,
    fileName: image.file_name,
    imageUrl: image.processed_url ?? image.original_url,
    originalUrl: image.original_url,
    processedUrl: image.processed_url ?? undefined,
    status: formatStatus(image.status),
  };
}

function getStatusClass(status: AssetStatus) {
  if (status === "Completed") {
    return "bg-green-100 text-green-700";
  }

  if (status === "Failed") {
    return "bg-red-100 text-red-700";
  }

  if (status === "Processing") {
    return "bg-violet-100 text-violet-700";
  }

  return "bg-slate-100 text-slate-600";
}

export function ProjectAssets({
  projectId,
  reloadKey = 0,
  onSelectImage,
  onDeleted,
}: ProjectAssetsProps) {
  const { token } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [isLoading, setIsLoading] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadAssets = useCallback(async () => {
    if (!token) {
      return;
    }

    try {
      setIsLoading(true);
      setError("");

      const result = await imageService.list(projectId, token);
      setAssets(result.data.map(mapImageToAsset));
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load project assets.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, token]);

  useEffect(() => {
    loadAssets();
  }, [loadAssets, reloadKey]);

  function handleSelect(asset: Asset) {
    setSelectedAsset(asset.id);
    onSelectImage?.(asset);
  }

  async function handleDelete(assetId: string) {
    if (!token) {
      setError("You must be authenticated to delete images.");
      return;
    }

    try {
      setIsDeletingId(assetId);
      setError("");

      await imageService.remove(projectId, assetId, token);

      setAssets((prev) => prev.filter((asset) => asset.id !== assetId));

      if (selectedAsset === assetId) {
        setSelectedAsset(null);
      }

      onDeleted?.();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete image.";

      setError(message);
    } finally {
      setIsDeletingId(null);
    }
  }

  return (
    <section className="assets-section border rounded-lg bg-white shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold">
            Project Assets ({assets.length})
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Images listed from the project read model.
          </p>
        </div>

        <div className="flex space-x-2">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-2 rounded-md ${
              viewMode === "grid"
                ? "bg-violet-100 text-violet-600"
                : "text-slate-500 hover:bg-slate-100"
            }`}
            title="Grid view"
            type="button"
          >
            <Squares2X2Icon className="h-5 w-5" />
          </button>

          <button
            onClick={() => setViewMode("list")}
            className={`p-2 rounded-md ${
              viewMode === "list"
                ? "bg-violet-100 text-violet-600"
                : "text-slate-500 hover:bg-slate-100"
            }`}
            title="List view"
            type="button"
          >
            <Bars3Icon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}

      {isLoading && (
        <p className="text-sm text-slate-400 animate-pulse">Loading assets…</p>
      )}

      {!isLoading && assets.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-12 text-center">
          <p className="text-sm font-semibold text-slate-500">
            No images uploaded yet.
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Upload an image to start the processing flow.
          </p>
        </div>
      )}

      {!isLoading && assets.length > 0 && viewMode === "grid" && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {assets.map((asset) => (
            <div
              key={asset.id}
              onClick={() => handleSelect(asset)}
              className={`relative cursor-pointer rounded-lg border p-1 ${
                selectedAsset === asset.id
                  ? "border-violet-500"
                  : "border-transparent hover:border-slate-300"
              } transition`}
            >
              <img
                src={asset.imageUrl}
                alt={asset.fileName}
                className="rounded-lg w-full h-32 object-cover bg-slate-100"
              />

              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleDelete(asset.id);
                }}
                disabled={isDeletingId === asset.id}
                className="absolute top-2 right-2 bg-violet-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-violet-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Delete image"
                type="button"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>

              <div className="mt-2 flex items-center justify-between gap-2 px-1">
                <p className="text-xs text-slate-600 truncate">
                  {asset.fileName}
                </p>

                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getStatusClass(
                    asset.status,
                  )}`}
                >
                  {asset.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!isLoading && assets.length > 0 && viewMode === "list" && (
        <div className="space-y-2">
          {assets.map((asset) => (
            <div
              key={asset.id}
              onClick={() => handleSelect(asset)}
              className={`flex items-center space-x-4 p-2 rounded-lg border ${
                selectedAsset === asset.id
                  ? "border-violet-500"
                  : "border-transparent hover:border-slate-300"
              } transition cursor-pointer`}
            >
              <img
                src={asset.imageUrl}
                alt={asset.fileName}
                className="w-16 h-16 rounded-md object-cover bg-slate-100"
              />

              <div className="flex-1 min-w-0">
                <p className="font-semibold text-slate-700 truncate">
                  {asset.fileName}
                </p>

                <span
                  className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${getStatusClass(
                    asset.status,
                  )}`}
                >
                  {asset.status}
                </span>
              </div>

              <button
                onClick={(event) => {
                  event.stopPropagation();
                  handleDelete(asset.id);
                }}
                disabled={isDeletingId === asset.id}
                className="bg-violet-600 text-white rounded-full w-6 h-6 flex items-center justify-center hover:bg-violet-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                title="Delete image"
                type="button"
              >
                <XMarkIcon className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
