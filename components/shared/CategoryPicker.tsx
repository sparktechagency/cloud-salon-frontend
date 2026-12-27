"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, MessageCircleQuestion, Search, Tag } from "lucide-react";
import { toast } from "sonner";
import {
  useGetAllCategoryQuery,
  useGetMyCategoryRequestsQuery,
  useRequestCategoryMutation,
  useUpdateMyCategoryRequestMutation,
} from "@/features/category/category";
import CustomSelect from "@/components/ui/CustomSelect";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { getToken } from "@/utils/storage";

export type CategoryEntityType = "salon" | "professional" | "service" | "workspace";

export interface Category {
  _id: string;
  name: string;
  image?: string;
  description?: string;
  entityType?: CategoryEntityType;
  parentCategory?: { _id: string; name?: string } | string | null;
  ageGroups?: string[];
  status?: string;
  rejectionReason?: string;
  clarificationNote?: string;
}

export const idOf = (ref: { _id?: string } | string | null | undefined): string =>
  (typeof ref === "object" ? ref?._id : ref) || "";

/** Accepts the new arrays or the legacy single field coming from the API. */
export const toIdList = (list: unknown, legacy?: unknown): string[] => {
  const source = Array.isArray(list) && list.length > 0 ? list : legacy ? [legacy] : [];
  return source.map((item) => idOf(item as any)).filter(Boolean);
};

const listFrom = (res: any): Category[] => (Array.isArray(res?.data) ? res.data : []);

/** The signed-in user's own category requests of one type that are not approved yet. */
export function useOpenCategoryRequests(entityType: CategoryEntityType) {
  const { data, isLoading } = useGetMyCategoryRequestsQuery(undefined, { skip: !getToken() });
  const requests = listFrom(data).filter(
    (item) => item.entityType === entityType && item.status !== "active",
  );
  return {
    requests,
    awaitingReview: requests.filter((r) => r.status === "pending" || r.status === "needs_clarification"),
    isLoading,
  };
}

const REQUEST_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "Waiting for review", className: "bg-amber-500/10 text-amber-600 border-amber-500/30" },
  needs_clarification: { label: "Needs your answer", className: "bg-blue-500/10 text-blue-600 border-blue-500/30" },
  rejected: { label: "Not approved", className: "bg-destructive/10 text-destructive border-destructive/30" },
};

const inputClass =
  "w-full bg-background border border-border rounded-xl px-3.5 py-2 text-xs sm:text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";

interface CategoryPickerProps {
  entityType: CategoryEntityType;
  value: string[];
  onChange: (ids: string[]) => void;
  /** Leave both out to hide subcategories. */
  subValue?: string[];
  onSubChange?: (ids: string[]) => void;
  single?: boolean;
  /** Only offer categories suitable for this age group. */
  ageGroup?: string;
  allowRequests?: boolean;
  label?: string;
  required?: boolean;
  error?: string;
}

export default function CategoryPicker({
  entityType,
  value,
  onChange,
  subValue = [],
  onSubChange,
  single = false,
  ageGroup,
  allowRequests = true,
  label = "Categories",
  required = false,
  error,
}: CategoryPickerProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [showRequestForm, setShowRequestForm] = useState(false);

  const { data, isLoading, isError, refetch } = useGetAllCategoryQuery({
    entityType,
    limit: 200,
    ...(ageGroup ? { ageGroup } : {}),
  });

  // The public list only holds approved categories; the status check guards against anything else.
  const categories = useMemo(
    () => listFrom(data).filter((c) => !c.status || c.status === "active"),
    [data],
  );
  const topLevel = useMemo(() => categories.filter((c) => !idOf(c.parentCategory)), [categories]);

  const childrenOf = (parentId: string) => categories.filter((c) => idOf(c.parentCategory) === parentId);

  const query = searchTerm.trim().toLowerCase();
  const visible = query
    ? topLevel.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          childrenOf(c._id).some((child) => child.name.toLowerCase().includes(query)),
      )
    : topLevel;

  const toggle = (id: string) => {
    const isSelected = value.includes(id);
    const next = isSelected ? value.filter((v) => v !== id) : single ? [id] : [...value, id];
    onChange(next);
    if (onSubChange && subValue.length > 0) {
      const allowed = new Set(next.flatMap((parent) => childrenOf(parent).map((c) => c._id)));
      const kept = subValue.filter((sub) => allowed.has(sub));
      if (kept.length !== subValue.length) onSubChange(kept);
    }
  };

  const toggleSub = (id: string) => {
    if (!onSubChange) return;
    if (subValue.includes(id)) onSubChange(subValue.filter((v) => v !== id));
    else onSubChange(single ? [id] : [...subValue, id]);
  };

  const parentsWithChildren = onSubChange
    ? topLevel.filter((c) => value.includes(c._id) && childrenOf(c._id).length > 0)
    : [];

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground">
          {label} {required && <span className="text-destructive">*</span>}
          {!single && value.length > 0 && (
            <span className="ml-1.5 font-normal text-muted-foreground">({value.length} selected)</span>
          )}
        </span>
        {allowRequests && (
          <button
            type="button"
            onClick={() => setShowRequestForm((prev) => !prev)}
            className="text-xs font-semibold text-[#D99722] hover:underline cursor-pointer"
          >
            {showRequestForm ? "Cancel request" : "+ Request new"}
          </button>
        )}
      </div>

      {showRequestForm && (
        <CategoryRequestForm
          entityType={entityType}
          parents={topLevel}
          initialName={searchTerm.trim()}
          onDone={() => setShowRequestForm(false)}
        />
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
          placeholder="Search categories..."
          aria-label={`Search ${label.toLowerCase()}`}
          className={`${inputClass} pl-10`}
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
          <Loader2 className="w-4 h-4 animate-spin text-primary" /> Loading categories...
        </div>
      ) : isError ? (
        <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
          Categories could not be loaded.{" "}
          <button type="button" onClick={() => refetch()} className="text-[#D99722] font-semibold hover:underline cursor-pointer">
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <div className="p-4 rounded-xl border border-dashed border-border text-center text-xs text-muted-foreground">
          {query ? `Nothing matches "${searchTerm.trim()}".` : "No categories are available yet."}
          {allowRequests && " Use “Request new” to suggest one."}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
          {visible.map((category) => {
            const selected = value.includes(category._id);
            return (
              <button
                key={category._id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggle(category._id)}
                className={`p-2.5 rounded-xl border flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                  selected
                    ? "bg-primary/10 border-primary"
                    : "bg-card border-border hover:border-primary/40 hover:bg-accent/50"
                }`}
              >
                <span className="w-8 h-8 rounded-lg bg-background border border-border flex items-center justify-center overflow-hidden shrink-0">
                  {category.image ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={category.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Tag className="w-3.5 h-3.5 text-[#D99722]" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-foreground truncate">{category.name}</span>
                  {category.description && (
                    <span className="block text-[11px] text-muted-foreground truncate">{category.description}</span>
                  )}
                </span>
                <span
                  className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center shrink-0 ${
                    selected ? "bg-primary border-primary text-primary-foreground" : "border-border"
                  }`}
                >
                  {selected && <Check className="w-3 h-3 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {parentsWithChildren.map((parent) => (
        <div key={parent._id} className="space-y-1.5">
          <p className="text-[11px] font-semibold text-muted-foreground">
            {parent.name} subcategories <span className="font-normal">(optional)</span>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {childrenOf(parent._id).map((child) => {
              const active = subValue.includes(child._id);
              return (
                <button
                  key={child._id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleSub(child._id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#D99722] text-white border-[#D99722]"
                      : "bg-card text-foreground border-border hover:border-[#D99722]/50"
                  }`}
                >
                  {child.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {error && <p className="text-destructive text-[11px] font-medium">{error}</p>}

      {allowRequests && <MyCategoryRequests entityType={entityType} />}
    </div>
  );
}

function CategoryRequestForm({
  entityType,
  parents,
  initialName,
  onDone,
}: {
  entityType: CategoryEntityType;
  parents: Category[];
  initialName: string;
  onDone: () => void;
}) {
  const [name, setName] = useState(initialName);
  const [parentCategory, setParentCategory] = useState("");
  const [description, setDescription] = useState("");
  const [requestCategory, { isLoading }] = useRequestCategoryMutation();

  // Not a <form>: the picker is used inside other forms.
  const submit = async () => {
    if (!name.trim()) {
      toast.error("Please enter a category name");
      return;
    }
    try {
      await requestCategory({
        name: name.trim(),
        entityType,
        ...(parentCategory ? { parentCategory } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
      }).unwrap();
      toast.success("Request sent. You can use the category once our team approves it.");
      onDone();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to send the category request"));
    }
  };

  return (
    <div className="p-3.5 rounded-xl border border-[#D99722]/40 bg-[#D99722]/5 space-y-2.5">
      <p className="text-xs text-foreground">
        Can&apos;t find the right category? Tell us what is missing. It becomes selectable after approval.
      </p>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
        placeholder="Category name"
        aria-label="New category name"
        className={inputClass}
      />
      <CustomSelect
        value={parentCategory}
        onChange={setParentCategory}
        options={[
          { value: "", label: "Main category (no parent)" },
          ...parents.map((p) => ({ value: p._id, label: `Subcategory of ${p.name}` })),
        ]}
      />
      <textarea
        rows={2}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="What does it cover? (helps us approve it faster)"
        aria-label="New category description"
        className={`${inputClass} resize-none`}
      />
      <button
        type="button"
        disabled={isLoading}
        onClick={submit}
        className="px-4 py-2 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
      >
        {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        Send request
      </button>
    </div>
  );
}

function MyCategoryRequests({ entityType }: { entityType: CategoryEntityType }) {
  const { requests } = useOpenCategoryRequests(entityType);
  if (requests.length === 0) return null;
  return (
    <div className="space-y-2 pt-2 border-t border-border/60">
      <p className="text-[11px] font-semibold text-muted-foreground">Your category requests</p>
      {requests.map((request) => (
        <CategoryRequestRow key={request._id} request={request} />
      ))}
    </div>
  );
}

function CategoryRequestRow({ request }: { request: Category }) {
  const [isAnswering, setIsAnswering] = useState(false);
  const [name, setName] = useState(request.name);
  const [description, setDescription] = useState(request.description || "");
  const [updateRequest, { isLoading }] = useUpdateMyCategoryRequestMutation();
  const status = REQUEST_STATUS[request.status || "pending"] || REQUEST_STATUS.pending;

  const submit = async () => {
    if (!name.trim() || !description.trim()) {
      toast.error("Please fill in the name and describe the category");
      return;
    }
    try {
      await updateRequest({
        id: request._id,
        data: { name: name.trim(), description: description.trim() },
      }).unwrap();
      toast.success("Thanks! Your answer was sent for review.");
      setIsAnswering(false);
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to send your answer"));
    }
  };

  return (
    <div className="p-2.5 rounded-xl border border-border bg-card space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-foreground truncate">{request.name}</span>
        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold shrink-0 ${status.className}`}>
          {status.label}
        </span>
      </div>
      {request.status === "rejected" && request.rejectionReason && (
        <p className="text-[11px] text-muted-foreground">Reason: {request.rejectionReason}</p>
      )}
      {request.status === "needs_clarification" && (
        <>
          <p className="text-[11px] text-foreground flex items-start gap-1.5">
            <MessageCircleQuestion className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            {request.clarificationNote || "Our team needs a bit more detail."}
          </p>
          {isAnswering ? (
            <div className="space-y-2">
              <input value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.preventDefault()} aria-label="Category name" className={inputClass} />
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Your answer"
                aria-label="Your answer"
                className={`${inputClass} resize-none`}
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={submit}
                  className="px-3 py-1.5 rounded-lg bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {isLoading ? "Sending..." : "Send answer"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsAnswering(false)}
                  className="px-3 py-1.5 rounded-lg border border-border text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setIsAnswering(true)}
              className="text-xs font-semibold text-[#D99722] hover:underline cursor-pointer"
            >
              Answer
            </button>
          )}
        </>
      )}
    </div>
  );
}
