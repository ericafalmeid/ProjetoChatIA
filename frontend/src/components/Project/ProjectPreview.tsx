import { ArrowDownTrayIcon } from "@heroicons/react/24/solid";

type PreviewProps = {
  originalUrl?: string;
  processedUrl?: string;
  fileName?: string;
  status?: "Pending" | "Processing" | "Failed" | "Completed" | null;
};

export function ProjectPreview({
  originalUrl,
  processedUrl,
  fileName,
  status,
}: PreviewProps) {
  // Helper para renderizar o lado direito conforme o status
  function renderRightSide() {
    if (!status) {
      return (
        <div className="flex items-center justify-center h-full text-slate-400 font-medium">
          Select an image from assets
        </div>
      );
    }

    switch (status) {
      case "Pending":
      case "Processing":
        return (
          <div className="flex items-center justify-center h-full text-slate-400 font-medium">
            Image not processed yet
          </div>
        );
      case "Failed":
        return (
          <div className="flex items-center justify-center h-full text-red-500 font-semibold">
            Processing failed
          </div>
        );
      case "Completed":
        return (
          <img
            src={processedUrl}
            alt="Processed image"
            className="w-full h-full object-cover rounded-lg"
          />
        );
      default:
        return (
          <div className="flex items-center justify-center h-full text-slate-400 font-medium">
            Select an image from assets
          </div>
        );
    }
  }

  return (
    <section className="preview-section border rounded-lg bg-white shadow-sm p-6">

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
 
        {/* Left side: Before */}
        <div className="relative bg-slate-100 rounded-lg overflow-hidden h-80 flex items-center justify-center">
        {!originalUrl ? (
            <p className="text-slate-400 font-medium">
            Select an image from assets
            </p>
        ) : (
            <img
            src={originalUrl}
            alt="Original image"
            className="w-full h-full object-cover"
            />
        )}
        <span
            className={`absolute top-2 left-2 text-xs font-semibold px-2 py-1 rounded ${
            originalUrl
                ? "bg-slate-700 text-white"
                : "bg-slate-300 text-slate-600"
            }`}
        >
            Before
        </span>
        </div>

        {/* Right side: After */}
        <div className="relative bg-slate-100 rounded-lg overflow-hidden h-80 flex items-center justify-center">
        {renderRightSide()}
        <span
            className={`absolute top-2 right-2 text-xs font-semibold px-2 py-1 rounded ${
            status === "Completed"
                ? "bg-violet-600 text-white"
                : "bg-violet-200 text-violet-600"
            }`}
        >
            After
        </span>
        </div>

      </div>

      {/* Footer info */}
      <div className="flex items-center justify-between mt-4 text-sm text-slate-600">
        <div className="flex items-center space-x-2">
          {fileName && (
            <p className="font-semibold text-slate-700">{fileName}</p>
          )}
          {status === "Completed" && (
            <p className="text-slate-500">Processed 2 minutes ago</p>
          )}
        </div>

        {status === "Completed" && processedUrl && (
          <button
            onClick={() => window.open(processedUrl, "_blank")}
            className="flex items-center space-x-1 bg-violet-600 text-white px-3 py-1 rounded-lg hover:bg-violet-700 transition"
          >
            <ArrowDownTrayIcon className="h-4 w-4" />
            <span>Download</span>
          </button>
        )}
      </div>
    </section>
  );
}
