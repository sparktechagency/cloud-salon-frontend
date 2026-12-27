"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCreateBusinessMutation } from "@/features/business/businessApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import CategoryPicker, { toIdList, useOpenCategoryRequests } from "@/components/shared/CategoryPicker";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { StepActions } from "./StepShell";

export default function CategoriesStep({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const { data } = useGetMyProfileQuery(undefined);
  const [savePro, { isLoading }] = useCreateBusinessMutation();
  const { awaitingReview } = useOpenCategoryRequests("professional");
  const pro = data?.data?.roleRef;
  const [loaded, setLoaded] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);
  const [subCategories, setSubCategories] = useState<string[]>([]);

  useEffect(() => {
    if (loaded || !pro || typeof pro !== "object") return;
    setLoaded(true);
    setCategories(toIdList(pro.categories, pro.category));
    setSubCategories(toIdList(pro.subCategories, pro.subCategory));
  }, [pro, loaded]);

  const waitingOnly = categories.length === 0 && awaitingReview.length > 0;

  const handleSave = async () => {
    if (waitingOnly) {
      onSkip();
      return;
    }
    try {
      await savePro({ categories, subCategories }).unwrap();
      onDone();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to save your categories"));
    }
  };

  return (
    <div className="space-y-4">
      <CategoryPicker
        entityType="professional"
        label="What do you do?"
        required
        value={categories}
        onChange={setCategories}
        subValue={subCategories}
        onSubChange={setSubCategories}
      />
      {waitingOnly && (
        <p className="text-xs text-muted-foreground rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
          Your requested category is being reviewed. You can carry on now and select it here once it
          is approved, or pick another category in the meantime.
        </p>
      )}
      <StepActions
        isSaving={isLoading}
        disabled={categories.length === 0 && !waitingOnly}
        onClick={handleSave}
        label={waitingOnly ? "Continue while under review" : "Save and continue"}
      />
    </div>
  );
}
