"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCreateServicesMutation, useUpdateServicesMutation } from "@/features/services/servicesApi";
import AgeGroupPicker, { useAgeGroups } from "@/components/shared/AgeGroupPicker";
import CategoryPicker, { idOf } from "@/components/shared/CategoryPicker";
import CustomSelect from "@/components/ui/CustomSelect";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface CategoryRef {
  _id?: string;
  name?: string;
  image?: string;
}

export interface ServiceItem {
  _id: string;
  name: string;
  category?: CategoryRef | string;
  subCategory?: CategoryRef | string | null;
  description: string;
  priceInUSD: number;
  durationInMinutes: number;
  requiredResources?: string[];
  workspaceType?: string | null;
  workingRadiusKm?: number | null;
  ageGroups?: string[];
  status?: string;
  uid?: string;
}

const WORKSPACE_TYPE_OPTIONS = [
  { value: "", label: "Any workspace" },
  { value: "chair", label: "Styling chair" },
  { value: "station", label: "Station" },
  { value: "private_room", label: "Private room" },
  { value: "other", label: "Other" },
];

const fieldClass =
  "w-full bg-background border border-input rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-muted-foreground";
const labelClass = "text-xs font-semibold text-foreground block";

interface ServiceFormProps {
  /** Existing service to edit; leave out to create one. */
  service?: ServiceItem | null;
  onSaved: () => void;
  onCancel?: () => void;
  submitLabel?: string;
  /** Travel radius only applies to independents. */
  showRadius?: boolean;
}

export default function ServiceForm({ service, onSaved, onCancel, submitLabel, showRadius = false }: ServiceFormProps) {
  const [createService, { isLoading: isCreating }] = useCreateServicesMutation();
  const [updateService, { isLoading: isUpdating }] = useUpdateServicesMutation();
  const { ageGroups: allAgeGroups } = useAgeGroups();
  const isSaving = isCreating || isUpdating;

  const [form, setForm] = useState({
    name: service?.name || "",
    category: idOf(service?.category as any),
    subCategory: idOf(service?.subCategory as any),
    description: service?.description || "",
    priceInUSD: service ? String(service.priceInUSD ?? "") : "",
    durationInMinutes: service ? String(service.durationInMinutes ?? "") : "",
    requiredResources: (service?.requiredResources || []).join(", "),
    workspaceType: service?.workspaceType || "",
    workingRadiusKm: service?.workingRadiusKm != null ? String(service.workingRadiusKm) : "",
    ageGroups: service?.ageGroups || [],
  });
  const [ageGroupsTouched, setAgeGroupsTouched] = useState(false);
  const patch = (changes: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...changes }));

  // A service suits every age unless the professional narrows it down.
  useEffect(() => {
    if (ageGroupsTouched || allAgeGroups.length === 0) return;
    setForm((prev) =>
      prev.ageGroups.length > 0 ? prev : { ...prev, ageGroups: allAgeGroups.map((g) => g.key) },
    );
  }, [allAgeGroups, ageGroupsTouched]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.priceInUSD);
    const duration = Number(form.durationInMinutes);
    const problem = !form.name.trim()
      ? "Please enter a service name"
      : !form.category
        ? "Please choose a category for this service"
        : allAgeGroups.length > 0 && form.ageGroups.length === 0
          ? "Please choose at least one age group"
          : !form.description.trim()
            ? "Please describe the service"
            : form.priceInUSD === "" || !(price >= 0)
              ? "Please enter a valid price"
              : !(duration > 0)
                ? "Please enter how long the service takes"
                : "";
    if (problem) {
      toast.error(problem);
      return;
    }

    const payload: Record<string, any> = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      priceInUSD: price,
      durationInMinutes: duration,
      requiredResources: form.requiredResources.split(",").map((r) => r.trim()).filter(Boolean),
      workspaceType: form.workspaceType || null,
    };
    if (form.ageGroups.length > 0) payload.ageGroups = form.ageGroups;
    if (form.subCategory) payload.subCategory = form.subCategory;
    else if (service) payload.subCategory = null;
    if (form.workingRadiusKm !== "") payload.workingRadiusKm = Number(form.workingRadiusKm) || 0;
    else if (service?.workingRadiusKm != null) payload.workingRadiusKm = null;

    try {
      const res = service
        ? await updateService({ id: service._id, data: payload }).unwrap()
        : await createService(payload).unwrap();
      toast.success(res?.message || (service ? "Service updated" : "Service created"));
      onSaved();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to save service"));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <label htmlFor="service-name" className={labelClass}>
          Service name <span className="text-destructive">*</span>
        </label>
        <input
          id="service-name"
          type="text"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder="Name customers will see"
          className={fieldClass}
        />
      </div>

      <CategoryPicker
        entityType="service"
        single
        required
        label="Category"
        value={form.category ? [form.category] : []}
        onChange={(ids) => patch({ category: ids[0] || "" })}
        subValue={form.subCategory ? [form.subCategory] : []}
        onSubChange={(ids) => patch({ subCategory: ids[0] || "" })}
      />

      <div className="space-y-1.5">
        <span className={labelClass}>Suitable age groups</span>
        <AgeGroupPicker
          value={form.ageGroups}
          onChange={(ageGroups) => {
            setAgeGroupsTouched(true);
            patch({ ageGroups });
          }}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="service-description" className={labelClass}>
          Description <span className="text-destructive">*</span>
        </label>
        <textarea
          id="service-description"
          rows={3}
          value={form.description}
          onChange={(e) => patch({ description: e.target.value })}
          placeholder="What is included, and who is it for?"
          className={`${fieldClass} resize-none`}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="service-price" className={labelClass}>
            Price ($) <span className="text-destructive">*</span>
          </label>
          <input
            id="service-price"
            type="number"
            min={0}
            step="0.01"
            value={form.priceInUSD}
            onChange={(e) => patch({ priceInUSD: e.target.value })}
            placeholder="0.00"
            className={fieldClass}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="service-duration" className={labelClass}>
            Duration (minutes) <span className="text-destructive">*</span>
          </label>
          <input
            id="service-duration"
            type="number"
            min={1}
            value={form.durationInMinutes}
            onChange={(e) => patch({ durationInMinutes: e.target.value })}
            placeholder="e.g. 60"
            className={fieldClass}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <span className={labelClass}>Workspace needed</span>
          <CustomSelect
            value={form.workspaceType}
            onChange={(workspaceType) => patch({ workspaceType })}
            options={WORKSPACE_TYPE_OPTIONS}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="service-resources" className={labelClass}>
            Equipment needed <span className="text-muted-foreground font-normal">(comma separated)</span>
          </label>
          <input
            id="service-resources"
            type="text"
            value={form.requiredResources}
            onChange={(e) => patch({ requiredResources: e.target.value })}
            placeholder="e.g. Wash basin, Mirror"
            className={fieldClass}
          />
        </div>
        {showRadius && (
          <div className="space-y-1.5">
            <label htmlFor="service-radius" className={labelClass}>
              Travel radius for this service (km)
            </label>
            <input
              id="service-radius"
              type="number"
              min={0}
              value={form.workingRadiusKm}
              onChange={(e) => patch({ workingRadiusKm: e.target.value })}
              placeholder="Uses your profile radius"
              className={fieldClass}
            />
          </div>
        )}
      </div>

      <div className="pt-4 flex items-center gap-3 border-t border-border">
        <button
          type="submit"
          disabled={isSaving}
          className="px-6 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 disabled:opacity-50"
        >
          {isSaving && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitLabel || (service ? "Save changes" : "Create service")}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-xl bg-secondary border border-border text-muted-foreground hover:text-foreground text-sm font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
