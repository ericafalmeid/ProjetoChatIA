import { useMemo, useState } from "react";
import {
  uploadImages,
  type ProcessingOptions,
  type UploadImagesResponse,
} from "../../services/uploadService";
import { useAuth } from "../../context/AuthContext";

type SelectedImagePreview = {
  id: string;
  file: File;
  previewUrl: string;
};

type ProjectImageUploadFormProps = {
  projectId: string;
  processingOptions: ProcessingOptions;
  onUploadSuccess?: () => void;
};

const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxImagesPerUpload = 10;

export function ProjectImageUploadForm({
  projectId,
  processingOptions,
  onUploadSuccess,
}: ProjectImageUploadFormProps) {
  const { token } = useAuth();
  const [selectedImages, setSelectedImages] = useState<SelectedImagePreview[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<UploadImagesResponse | null>(null);
  const [error, setError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const selectedFiles = useMemo(
    () => selectedImages.map((selectedImage) => selectedImage.file),
    [selectedImages],
  );

  function revokePreviewUrls(images: SelectedImagePreview[]) {
    images.forEach((image) => URL.revokeObjectURL(image.previewUrl));
  }

  function clearSelectedImages() {
    revokePreviewUrls(selectedImages);
    setSelectedImages([]);
  }

  function addFiles(files: File[]) {
    setResponse(null);
    setError("");

    if (files.length === 0) {
      return;
    }

    const invalidFile = files.find(
      (file) => !allowedTypes.includes(file.type),
    );

    if (invalidFile) {
      setError("Invalid format. Please upload JPEG, PNG or WEBP.");
      return;
    }

    const availableSlots = maxImagesPerUpload - selectedImages.length;

    if (files.length > availableSlots) {
      setError(
        `Maximum ${maxImagesPerUpload} images allowed per upload.`,
      );
      return;
    }

    const newImages = files.map((file, index) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Date.now()}-${index}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setSelectedImages((current) => [...current, ...newImages]);
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);

    addFiles(files);

    event.target.value = "";
  }

  function handleDragOver(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();

    setIsDragging(false);

    const files = Array.from(event.dataTransfer.files);

    if (files.length === 0) {
      return;
    }

    const invalidFile = files.find(
      (file) => !allowedTypes.includes(file.type),
    );

    if (invalidFile) {
      setError("Invalid format. Please upload JPEG, PNG or WEBP.");
      return;
    }

    const availableSlots = maxImagesPerUpload - selectedImages.length;

    if (files.length > availableSlots) {
      setError(
        `You can upload a maximum of ${maxImagesPerUpload} images.`,
      );
      return;
    }

    const newImages = files.map((file, index) => ({
      id: `${file.name}-${file.size}-${file.lastModified}-${Date.now()}-${index}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setSelectedImages((current) => [...current, ...newImages]);
  }

  function handleRemoveImage(imageId: string) {
    setSelectedImages((currentImages) => {
      const removedImage = currentImages.find(
        (selectedImage) => selectedImage.id === imageId,
      );

      if (removedImage) {
        URL.revokeObjectURL(removedImage.previewUrl);
      }

      return currentImages.filter(
        (selectedImage) => selectedImage.id !== imageId,
      );
    });
  }

  async function handleSaveImages() {
    if (selectedFiles.length === 0) {
      setError("Please select at least one image before saving.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setResponse(null);

      const data = await uploadImages(
        selectedFiles,
        projectId,
        token,
        processingOptions,
      );

      setResponse(data);
      clearSelectedImages();
      onUploadSuccess?.();
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unexpected error while saving images.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`upload-card rounded-lg border-2 border-dashed ${
        isDragging ? "border-violet-500 bg-violet-50" : "border-violet-300 bg-slate-50"
      } p-10 text-center transition hover:bg-slate-100`}
    >
      {selectedImages.length === 0 ? (
        <div className="flex flex-col items-center justify-center space-y-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="h-10 w-10 text-violet-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1M12 12V4m0 0l-4 4m4-4l4 4"
            />
          </svg>

          <p className="font-medium text-slate-700">
            Drag and drop your images here
          </p>

          <p className="text-sm text-slate-500">or</p>

          {/* Só o botão Upload aparece no início */}
          <label
            htmlFor="images"
            className="cursor-pointer rounded-lg bg-violet-600 px-6 py-2 font-semibold text-white transition hover:bg-violet-700"
          >
            Upload Images
          </label>
          <input
            id="images"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            onChange={handleImageChange}
            className="hidden"
          />

          <p className="mt-2 text-xs text-slate-400">
            PNG, JPG, WEBP up to 5MB each. Max {maxImagesPerUpload} images.
          </p>

          <div className="flex flex-wrap justify-center gap-2">
            <p className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Preset: {processingOptions.preset}
            </p>
            <p className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Model: {processingOptions.model}
            </p>
            <p className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Quality: {processingOptions.quality}%
            </p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center space-y-4">
          <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
            {selectedImages.map((selectedImage) => (
              <div key={selectedImage.id} className="relative">
                <button
                  onClick={() => handleRemoveImage(selectedImage.id)}
                  className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition hover:border-red-400 hover:text-red-500"
                  title="Remove image"
                  type="button"
                >
                  ×
                </button>

                <img
                  src={selectedImage.previewUrl}
                  alt={selectedImage.file.name}
                  className="h-32 w-full rounded-md border border-slate-200 object-cover"
                />

                <p className="mt-2 truncate text-xs font-medium text-slate-600">
                  {selectedImage.file.name}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            <p className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Preset: {processingOptions.preset}
            </p>
            <p className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Model: {processingOptions.model}
            </p>
            <p className="rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-700">
              Creativity: {processingOptions.creativity}%
            </p>
          </div>

          {/* Depois do upload: Process + Add More */}
          <div className="flex gap-4">
            <button
              onClick={handleSaveImages}
              disabled={loading}
              className="rounded-lg bg-violet-600 px-6 py-2 font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
              type="button"
            >
              {loading
                ? "Processing..."
                : `Process ${selectedImages.length} Image(s)`}
            </button>

            <label
              htmlFor="images-more"
              className="cursor-pointer rounded-lg border border-violet-300 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-50"
            >
              + Add More Images
            </label>
            <input
              id="images-more"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleImageChange}
              className="hidden"
            />
          </div>
        </div>
      )}

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      {response && (
        <div className="event-result mt-6 text-left">
          <h3 className="mb-2 text-md font-bold">Events Published</h3>
          <p className="mb-2 text-xs text-slate-600">
            {response.total} image(s) stored in MinIO and sent to RabbitMQ.
          </p>
          <pre className="overflow-x-auto rounded-lg bg-slate-100 p-2 text-xs">
            {JSON.stringify(response.events, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}