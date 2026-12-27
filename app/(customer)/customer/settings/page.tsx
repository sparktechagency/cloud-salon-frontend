"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Eye, EyeOff } from "lucide-react";
import {
  useGetMyProfileQuery,
  useUpdateMyProfileMutation,
  useChangePasswordMutation,
} from "@/features/profile/profileApi";
import { PhoneInput } from "@/components/ui/phone-input";
import AgeGroupPicker from "@/components/shared/AgeGroupPicker";
import CategoryPicker, { toIdList } from "@/components/shared/CategoryPicker";
import ChangeAccountType from "@/components/shared/ChangeAccountType";
import { useUploadMutation } from "@/features/upload/uploadApi";
import { getErrorMessage } from "@/utils/getErrorMessage";

type SettingsTab = "Profile" | "Work on Cloud Salon" | "Change Password";

export default function CustomerSettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("Profile");
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("tab") === "work") setActiveTab("Work on Cloud Salon");
  }, []);
  const [uploadImage, { isLoading: isUploadingPhoto }] = useUploadMutation();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Password Visibility States
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // RTK Query Hooks
  const { data: profileResponse, isLoading: isProfileLoading } = useGetMyProfileQuery(undefined);
  const [updateMyProfile, { isLoading: isUpdating }] = useUpdateMyProfileMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();

  const profileData = profileResponse?.data;

  // Profile Form State
  const [profileForm, setProfileForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    ageGroup: "",
    preferredCategories: [] as string[],
  });

  // Sync profile data from API GET response
  useEffect(() => {
    if (profileData) {
      setProfileForm({
        firstName: profileData.firstName || "",
        lastName: profileData.lastName || "",
        email: profileData.email || "",
        phone: typeof profileData.phone === "object" ? profileData.phone?.number || "" : profileData.phone || "",
        ageGroup: profileData.ageGroup || "",
        preferredCategories: toIdList(profileData.preferredCategories),
      });
      if (profileData.image) {
        setAvatarPreview(profileData.image);
      }
    }
  }, [profileData]);

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }
    const body = new FormData();
    body.append("image", file);
    try {
      const res = await uploadImage(body).unwrap();
      const url = res?.data?.images?.[0];
      if (!url) throw new Error("No image was returned");
      setAvatarPreview(url);
      toast.success("Photo uploaded. Save changes to use it.");
    } catch (err: any) {
      toast.error(getErrorMessage(err, "The photo could not be uploaded"));
    }
  };

  const handleSaveProfile = async () => {
    try {
      const payload = {
        firstName: profileForm.firstName,
        lastName: profileForm.lastName,
        image: avatarPreview || profileData?.image || "",
        phone: {
          countryCode: profileData?.phone?.countryCode || "",
          number: profileForm.phone || "",
        },
        ageGroup: profileForm.ageGroup || null,
        preferredCategories: profileForm.preferredCategories,
      };

      const res = await updateMyProfile(payload).unwrap();
      toast.success(res?.message || "Profile updated successfully!");
    } catch (err: any) {
      toast.error(err?.data?.message || err?.message || "Failed to update profile");
    }
  };

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordErrors, setPasswordErrors] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });



  return (
    <div className="space-y-6">
      {/* Page Title */}
      <h1 className="font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight">
        Settings
      </h1>

      {/* Main Settings Layout (Sidebar Navigation + Tab Content) */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Left Sidebar Menu */}
        <div className="w-full md:w-56 lg:w-64 shrink-0 bg-card border border-border rounded-lg overflow-hidden shadow-xs divide-y divide-border">
          {(["Profile", "Work on Cloud Salon", "Change Password"] as SettingsTab[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`w-full text-left px-5 py-4 text-sm transition-all cursor-pointer ${isActive
                  ? "bg-primary/15 text-primary font-medium"
                  : "text-foreground hover:bg-accent font-normal"
                  }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Right Tab Content Card */}
        <div className="flex-1 w-full bg-card border border-border rounded-lg p-6 sm:p-8">
          {/* ------------------------------------------------------------- */}
          {/* TAB 1: PROFILE INFORMATION */}
          {/* ------------------------------------------------------------- */}
          {activeTab === "Profile" && (
            <div className="space-y-6">
              <h2 className="font-bold text-xl sm:text-2xl text-foreground">
                Profile Information
              </h2>

              {isProfileLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : (
                <>
                  {/* Avatar Photo Section */}
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-full bg-primary text-primary-foreground font-bold text-2xl flex items-center justify-center shadow-xs shrink-0 overflow-hidden">
                      {avatarPreview ? (
                        <Image
                          src={avatarPreview}
                          alt="Profile Avatar"
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <span>{profileForm.firstName ? profileForm.firstName[0].toUpperCase() : "U"}</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <h3 className="font-bold text-lg text-foreground">
                        {profileForm.firstName} {profileForm.lastName}
                      </h3>
                      <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleImageChange}
                        accept="image/*"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-secondary-foreground text-xs sm:text-sm font-medium transition-colors cursor-pointer border border-border"
                      >
                        {isUploadingPhoto ? "Uploading..." : "Change photo"}
                      </button>
                    </div>
                  </div>

                  {/* Form Input Fields Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground block">
                        First name
                      </label>
                      <input
                        type="text"
                        value={profileForm.firstName}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, firstName: e.target.value })
                        }
                        className="w-full bg-accent border border-border rounded-sm px-4 py-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground block">
                        Last name
                      </label>
                      <input
                        type="text"
                        value={profileForm.lastName}
                        onChange={(e) =>
                          setProfileForm({ ...profileForm, lastName: e.target.value })
                        }
                        className="w-full bg-accent border border-border rounded-sm px-4 py-3 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground block">
                        Email
                      </label>
                      <input
                        type="email"
                        value={profileForm.email}
                        readOnly
                        disabled
                        className="w-full bg-accent/60 border border-border rounded-sm px-4 py-3 text-sm text-muted-foreground outline-none cursor-not-allowed"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-foreground block">
                        Phone
                      </label>
                      <PhoneInput
                        value={profileForm.phone}
                        onChange={(val) =>
                          setProfileForm({ ...profileForm, phone: val || "" })
                        }
                        placeholder="Enter phone number"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <p className="text-xs font-semibold text-foreground">
                        Age group{" "}
                        <span className="text-muted-foreground font-normal">(we show services for this age first)</span>
                      </p>
                      <AgeGroupPicker
                        single
                        allLabel="All ages"
                        value={profileForm.ageGroup ? [profileForm.ageGroup] : []}
                        onChange={(keys) => setProfileForm((prev) => ({ ...prev, ageGroup: keys[0] || "" }))}
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <CategoryPicker
                        entityType="service"
                        label="Favourite service categories"
                        allowRequests={false}
                        value={profileForm.preferredCategories}
                        onChange={(preferredCategories) => setProfileForm((prev) => ({ ...prev, preferredCategories }))}
                      />
                    </div>
                  </div>

                  {/* Save Action */}
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handleSaveProfile}
                      disabled={isUpdating || isUploadingPhoto}
                      className="px-6 py-3 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2"
                    >
                      {isUpdating && <Loader2 className="w-4 h-4 animate-spin" />}
                      {isUpdating ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </>
              )}
            </div>
          )}



          {/* ------------------------------------------------------------- */}
          {/* TAB 3: SECURITY */}
          {/* ------------------------------------------------------------- */}
          {activeTab === "Work on Cloud Salon" && <ChangeAccountType />}

          {activeTab === "Change Password" && (
            <div className="space-y-6">
              <h2 className="font-bold text-xl sm:text-2xl text-foreground">
                Change Password
              </h2>

              <div className="bg-accent p-5 sm:p-6 rounded-lg space-y-3">
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-foreground">Password</h4>
                  <p className="text-xs text-muted-foreground">
                    Use at least 8 characters and do not reuse a password from another site.
                  </p>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPasswordModal(true)}
                    className="px-5 py-2.5 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground text-xs sm:text-sm font-medium transition-colors cursor-pointer"
                  >
                    Change Password
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Change Password Dialog Modal */}
      <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
        <DialogContent className="sm:max-w-md bg-card border border-border text-foreground p-6 rounded-lg shadow-lg">
          <DialogHeader className="space-y-1.5 text-left">
            <DialogTitle className="font-bold text-xl text-foreground">
              Change Password
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Enter your current password and a new password to update your account.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const errors = { oldPassword: "", newPassword: "", confirmPassword: "" };
              let isValid = true;

              if (!passwordForm.oldPassword.trim()) {
                errors.oldPassword = "Old password is required";
                isValid = false;
              }
              if (!passwordForm.newPassword.trim()) {
                errors.newPassword = "New password is required";
                isValid = false;
              } else if (passwordForm.newPassword.length < 8) {
                errors.newPassword = "Password must be at least 8 characters";
                isValid = false;
              }
              if (!passwordForm.confirmPassword.trim()) {
                errors.confirmPassword = "Confirm password is required";
                isValid = false;
              } else if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                errors.confirmPassword = "Passwords do not match";
                isValid = false;
              }

              setPasswordErrors(errors);
              if (!isValid) return;

              try {
                const payload = {
                  currentPassword: passwordForm.oldPassword,
                  newPassword: passwordForm.newPassword,
                  confirmPassword: passwordForm.confirmPassword,
                };
                const res = await changePassword(payload).unwrap();
                toast.success(res?.message || "Password changed successfully!");
                setShowPasswordModal(false);
                setPasswordForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
                setPasswordErrors({ oldPassword: "", newPassword: "", confirmPassword: "" });
              } catch (err: any) {
                toast.error(err?.data?.message || err?.message || "Failed to change password");
              }
            }}
            className="space-y-4 pt-2"
          >
            {/* Old Password Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Old password
              </label>
              <div className="relative">
                <input
                  type={showOldPassword ? "text" : "password"}
                  value={passwordForm.oldPassword}
                  onChange={(e) => {
                    setPasswordForm({ ...passwordForm, oldPassword: e.target.value });
                    if (passwordErrors.oldPassword)
                      setPasswordErrors((prev) => ({ ...prev, oldPassword: "" }));
                  }}
                  placeholder="Enter current password"
                  className={`w-full bg-accent border ${passwordErrors.oldPassword ? "border-destructive" : "border-border"
                    } rounded-sm px-4 py-2.5 pr-10 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary`}
                />
                <button
                  type="button"
                  onClick={() => setShowOldPassword(!showOldPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showOldPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.oldPassword && (
                <p className="text-[11px] text-destructive font-medium mt-1">
                  {passwordErrors.oldPassword}
                </p>
              )}
            </div>

            {/* New Password Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                New password
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? "text" : "password"}
                  value={passwordForm.newPassword}
                  onChange={(e) => {
                    setPasswordForm({ ...passwordForm, newPassword: e.target.value });
                    if (passwordErrors.newPassword)
                      setPasswordErrors((prev) => ({ ...prev, newPassword: "" }));
                  }}
                  placeholder="Enter new password"
                  className={`w-full bg-accent border ${passwordErrors.newPassword ? "border-destructive" : "border-border"
                    } rounded-sm px-4 py-2.5 pr-10 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary`}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.newPassword && (
                <p className="text-[11px] text-destructive font-medium mt-1">
                  {passwordErrors.newPassword}
                </p>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Confirm password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={passwordForm.confirmPassword}
                  onChange={(e) => {
                    setPasswordForm({ ...passwordForm, confirmPassword: e.target.value });
                    if (passwordErrors.confirmPassword)
                      setPasswordErrors((prev) => ({ ...prev, confirmPassword: "" }));
                  }}
                  placeholder="Confirm new password"
                  className={`w-full bg-accent border ${passwordErrors.confirmPassword ? "border-destructive" : "border-border"
                    } rounded-sm px-4 py-2.5 pr-10 text-sm text-foreground outline-none focus:ring-1 focus:ring-primary`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordErrors.confirmPassword && (
                <p className="text-[11px] text-destructive font-medium mt-1">
                  {passwordErrors.confirmPassword}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3">
              <button
                type="button"
                onClick={() => {
                  setShowPasswordModal(false);
                  setPasswordErrors({ oldPassword: "", newPassword: "", confirmPassword: "" });
                }}
                className="px-4 py-2 rounded-sm border border-border text-foreground hover:bg-accent text-xs font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isChangingPassword}
                className="px-5 py-2 rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                {isChangingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {isChangingPassword ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}