"use client";

import { useSelector } from "react-redux";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";

/** Age group the logged-in customer saved in their settings ("" when unknown or not a customer). */
export function usePreferredAgeGroup(): string {
  const token = useSelector((state: any) => state.auth?.token);
  const { data } = useGetMyProfileQuery(undefined, { skip: !token });
  const user = data?.data;
  return token && user?.ageGroup ? String(user.ageGroup) : "";
}
