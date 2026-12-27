"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useCreateBusinessMutation } from "@/features/business/businessApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { StepActions, stepFieldClass, stepLabelClass } from "./StepShell";

export default function ProfileStep({ onDone }: { onDone: () => void }) {
  const { data } = useGetMyProfileQuery(undefined);
  const [savePro, { isLoading }] = useCreateBusinessMutation();
  const pro = data?.data?.roleRef;
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState({
    title: "",
    quote: "",
    bio: "",
    experienceYears: "",
    startingPriceInUSD: "",
  });

  useEffect(() => {
    if (loaded || !pro || typeof pro !== "object") return;
    setLoaded(true);
    setForm({
      title: pro.title || "",
      quote: pro.quote || "",
      bio: pro.bio || "",
      experienceYears: pro.experienceYears ? String(pro.experienceYears) : "",
      startingPriceInUSD: pro.startingPriceInUSD ? String(pro.startingPriceInUSD) : "",
    });
  }, [pro, loaded]);

  const field = (key: keyof typeof form) => ({
    id: `profile-${key}`,
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value })),
    className: stepFieldClass,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const years = Number(form.experienceYears);
    const price = Number(form.startingPriceInUSD);
    const problem = !form.title.trim()
      ? "Please enter your professional title"
      : !form.bio.trim()
        ? "Please tell customers a little about yourself"
        : form.experienceYears === "" || !(years >= 0)
          ? "Please enter your years of experience (0 if you are just starting)"
          : !(price > 0)
            ? "Please enter your starting price"
            : "";
    if (problem) {
      toast.error(problem);
      return;
    }
    try {
      await savePro({
        title: form.title.trim(),
        quote: form.quote.trim(),
        bio: form.bio.trim(),
        experienceYears: years,
        startingPriceInUSD: price,
      }).unwrap();
      onDone();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to save your profile"));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="profile-title" className={stepLabelClass}>
          Professional title <span className="text-destructive">*</span>
        </label>
        <input type="text" placeholder="e.g. Hair colourist" {...field("title")} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="profile-quote" className={stepLabelClass}>
          Tagline <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input type="text" placeholder="One short line shown at the top of your profile" {...field("quote")} />
      </div>
      <div className="space-y-1.5">
        <label htmlFor="profile-bio" className={stepLabelClass}>
          About you <span className="text-destructive">*</span>
        </label>
        <textarea rows={4} placeholder="Your background, training and what customers can expect" {...field("bio")} />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="profile-experienceYears" className={stepLabelClass}>
            Years of experience <span className="text-destructive">*</span>
          </label>
          <input type="number" min={0} max={70} {...field("experienceYears")} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="profile-startingPriceInUSD" className={stepLabelClass}>
            Starting price (USD) <span className="text-destructive">*</span>
          </label>
          <input type="number" min={0} step="0.01" {...field("startingPriceInUSD")} />
        </div>
      </div>
      <StepActions isSaving={isLoading} />
    </form>
  );
}
