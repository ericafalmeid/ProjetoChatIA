import type { ReactElement } from "react";
import {
  ArrowUpIcon,
  CheckCircleIcon,
  CpuChipIcon,
  ScissorsIcon,
  SparklesIcon,
  UserCircleIcon,
} from "@heroicons/react/24/outline";
import type {
  ProcessingModel,
  ProcessingOptions,
  ProcessingPreset,
} from "../../services/uploadService";

type PresetOption = {
  id: ProcessingPreset;
  label: string;
  description: string;
  icon: ReactElement;
};

type ModelOption = {
  id: ProcessingModel;
  label: string;
  description: string;
};

type ProjectFiltersProps = {
  processingOptions: ProcessingOptions;
  onProcessingOptionsChange: (processingOptions: ProcessingOptions) => void;
};

const presets: PresetOption[] = [
  {
    id: "enhance",
    label: "Enhance Quality",
    description: "Improve clarity and sharpness",
    icon: <SparklesIcon className="h-5 w-5 text-violet-500" />,
  },
  {
    id: "remove-bg",
    label: "Remove Background",
    description: "Automatically remove backgrounds",
    icon: <ScissorsIcon className="h-5 w-5 text-violet-500" />,
  },
  {
    id: "anime-style",
    label: "Anime Style",
    description: "Transform into anime style",
    icon: <UserCircleIcon className="h-5 w-5 text-violet-500" />,
  },
  {
    id: "upscale",
    label: "Upscale Resolution",
    description: "Increase image resolution",
    icon: <ArrowUpIcon className="h-5 w-5 text-violet-500" />,
  },
];

const models: ModelOption[] = [
  {
    id: "gemini-flash",
    label: "Gemini Flash",
    description: "Faster processing with lower cost",
  },
  {
    id: "gemini-pro",
    label: "Gemini Pro",
    description: "Higher reasoning depth for complex edits",
  },
];

function clampValue(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function ProjectFilters({
  processingOptions,
  onProcessingOptionsChange,
}: ProjectFiltersProps) {
  function updateProcessingOptions(nextOptions: Partial<ProcessingOptions>) {
    onProcessingOptionsChange({
      ...processingOptions,
      ...nextOptions,
    });
  }

  function handleNumericOptionChange(
    field: "quality" | "creativity",
    value: string,
  ) {
    const fallback = field === "quality" ? 80 : 30;
    const parsedValue = Number(value);
    const nextValue = Number.isFinite(parsedValue) ? parsedValue : fallback;

    updateProcessingOptions({
      [field]: clampValue(nextValue, field === "quality" ? 1 : 0, 100),
    });
  }

  return (
    <section className="filters-card rounded-lg border bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold">AI Processing Options</h2>
          <p className="mt-1 text-sm text-slate-600">
            Choose model, preset and processing intensity.
          </p>
        </div>

        <CpuChipIcon className="h-6 w-6 text-violet-500" />
      </div>

      <div className="space-y-6">
        <div>
          <p className="mb-3 text-sm font-semibold text-slate-700">Preset</p>

          <div className="space-y-3">
            {presets.map((preset) => {
              const isSelected = processingOptions.preset === preset.id;

              return (
                <button
                  key={preset.id}
                  onClick={() => updateProcessingOptions({ preset: preset.id })}
                  className={`flex w-full items-center justify-between rounded-lg border p-3 text-left transition ${
                    isSelected
                      ? "border-violet-500 bg-violet-50"
                      : "border-slate-200 hover:border-violet-300"
                  }`}
                  type="button"
                >
                  <div className="flex items-center space-x-3">
                    {preset.icon}

                    <div>
                      <p
                        className={`font-semibold ${
                          isSelected ? "text-violet-600" : "text-slate-700"
                        }`}
                      >
                        {preset.label}
                      </p>

                      <p className="text-xs text-slate-500">
                        {preset.description}
                      </p>
                    </div>
                  </div>

                  {isSelected && (
                    <CheckCircleIcon className="h-5 w-5 text-violet-500" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="processing-model"
            className="mb-2 block text-sm font-semibold text-slate-700"
          >
            AI model
          </label>

          <select
            id="processing-model"
            value={processingOptions.model}
            onChange={(event) =>
              updateProcessingOptions({
                model: event.target.value as ProcessingModel,
              })
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.label}
              </option>
            ))}
          </select>

          <p className="mt-2 text-xs text-slate-500">
            {
              models.find((model) => model.id === processingOptions.model)
                ?.description
            }
          </p>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="quality"
              className="text-sm font-semibold text-slate-700"
            >
              Quality level
            </label>
            <span className="text-xs font-bold text-violet-600">
              {processingOptions.quality}%
            </span>
          </div>

          <input
            id="quality"
            type="range"
            min="1"
            max="100"
            value={processingOptions.quality}
            onChange={(event) =>
              handleNumericOptionChange("quality", event.target.value)
            }
            className="w-full accent-violet-600"
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="creativity"
              className="text-sm font-semibold text-slate-700"
            >
              Creativity
            </label>
            <span className="text-xs font-bold text-violet-600">
              {processingOptions.creativity}%
            </span>
          </div>

          <input
            id="creativity"
            type="range"
            min="0"
            max="100"
            value={processingOptions.creativity}
            onChange={(event) =>
              handleNumericOptionChange("creativity", event.target.value)
            }
            className="w-full accent-violet-600"
          />
        </div>
      </div>
    </section>
  );
}
