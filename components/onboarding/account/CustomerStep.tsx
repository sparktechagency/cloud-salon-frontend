"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useGetMyProfileQuery, useUpdateMyProfileMutation } from "@/features/profile/profileApi";
import AgeGroupPicker from "@/components/shared/AgeGroupPicker";
import CategoryPicker, { toIdList } from "@/components/shared/CategoryPicker";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { StepActions } from "./StepShell";

export default function CustomerStep({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const { data } = useGetMyProfileQuery(undefined);
  const [updateProfile, { isLoading }] = useUpdateMyProfileMutation();
  const profile = data?.data;
  const [loaded, setLoaded] = useState(false);
  const [ageGroup, setAgeGroup] = useState("");
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    if (loaded || !profile) return;
    setLoaded(true);
    setAgeGroup(profile.ageGroup || "");
    setCategories(toIdList(profile.preferredCategories));
  }, [profile, loaded]);

  const handleSave = async () => {
    try {
      await updateProfile({ ageGroup: ageGroup || null, preferredCategories: categories }).unwrap();
      onDone();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to save your preferences"));
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <p className="text-xs font-semibold text-foreground">Which age group are you in?</p>
        <AgeGroupPicker single value={ageGroup ? [ageGroup] : []} onChange={(keys) => setAgeGroup(keys[0] || "")} />
        <p className="text-[11px] text-muted-foreground">
          We show suitable services first. You can always browse every age group.
        </p>
      </div>
      <CategoryPicker
        entityType="service"
        label="Services you are interested in"
        ageGroup={ageGroup || undefined}
        allowRequests={false}
        value={categories}
        onChange={setCategories}
      />
      <StepActions
        isSaving={isLoading}
        disabled={!ageGroup}
        onClick={handleSave}
        label="Save and start browsing"
        secondaryLabel="Skip for now"
        onSecondary={onSkip}
      />
    </div>
  );
}
