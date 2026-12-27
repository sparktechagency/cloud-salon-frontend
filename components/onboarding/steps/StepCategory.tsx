"use client";

import CategoryPicker, { useOpenCategoryRequests } from "@/components/shared/CategoryPicker";

interface StepCategoryProps {
  formData: { categories: string[]; subCategories: string[] };
  setFormData: React.Dispatch<React.SetStateAction<any>>;
  errors: Record<string, string>;
}

export default function StepCategory({ formData, setFormData, errors }: StepCategoryProps) {
  const { awaitingReview } = useOpenCategoryRequests("salon");

  return (
    <div className="space-y-4 animate-in fade-in duration-200 pt-2">
      <CategoryPicker
        entityType="salon"
        label="Business categories"
        required
        value={formData.categories}
        onChange={(categories) => setFormData((prev: any) => ({ ...prev, categories }))}
        subValue={formData.subCategories}
        onSubChange={(subCategories) => setFormData((prev: any) => ({ ...prev, subCategories }))}
        error={errors.categories}
      />
      {formData.categories.length === 0 && awaitingReview.length > 0 && (
        <p className="p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-foreground">
          You can continue while <strong>{awaitingReview[0].name}</strong> is being reviewed. Once it is
          approved, add it in your business profile so customers can filter by it.
        </p>
      )}
    </div>
  );
}
