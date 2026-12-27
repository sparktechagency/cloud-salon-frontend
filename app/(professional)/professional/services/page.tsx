"use client";

import { useState } from "react";
import { useSelector } from "react-redux";
import Image from "next/image";
import ServiceForm, { ServiceItem } from "@/components/services/ServiceForm";
import { resolveAccountType } from "@/utils/accountHome";
import {
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Scissors,
  Tag,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useGetMyServicesQuery,
  useDeleteServicesMutation,
} from "@/features/services/servicesApi";
import { ListSkeleton } from "@/components/ui/skeleton";

export default function ProfessionalServicesPage() {
  const {
    data: servicesRes,
    isLoading: isServicesLoading,
    isError,
    error,
    refetch,
  } = useGetMyServicesQuery({});

  const [deleteService, { isLoading: isDeleting }] = useDeleteServicesMutation();
  const user = useSelector((state: { auth?: { user?: any } }) => state.auth?.user);

  const servicesList: ServiceItem[] = Array.isArray(servicesRes?.data)
    ? servicesRes.data
    : Array.isArray(servicesRes)
    ? servicesRes
    : [];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);

  const openForm = (service: ServiceItem | null) => {
    setEditingService(service);
    setIsModalOpen(true);
  };

  const handleDelete = async (serviceId: string) => {
    if (!confirm("Are you sure you want to delete this service?")) return;
    try {
      const res = await deleteService({ id: serviceId }).unwrap();
      toast.success(res?.message || "Service deleted successfully!");
    } catch (err: any) {
      console.error("Failed to delete service:", err);
      toast.error(err?.data?.message || err?.message || "Failed to delete service.");
    }
  };

  const activeServicesCount = servicesList.length;

  return (
    <div className="space-y-6 pb-16">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs sm:text-sm text-muted-foreground font-normal tracking-wide">
            {activeServicesCount} active service{activeServicesCount !== 1 ? "s" : ""}
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Services
          </h1>
        </div>

        <div>
          <button
            type="button"
            onClick={() => openForm(null)}
            className="px-4 py-2.5 rounded-sm bg-[#D99722] hover:bg-[#8F6929] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer flex items-center gap-2 shadow-xs active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Service</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {isServicesLoading ? (
        <div className="bg-card border border-border rounded-lg p-2">
          <ListSkeleton count={4} />
        </div>
      ) : isError ? (
        <div className="p-8 text-center bg-destructive/10 border border-destructive/20 rounded-lg flex flex-col items-center justify-center space-y-3">
          <AlertCircle className="w-8 h-8 text-destructive" />
          <p className="text-sm font-medium text-destructive">
            {(error as any)?.data?.message || "Failed to load services."}
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 bg-secondary text-foreground text-xs font-medium rounded-md hover:bg-secondary/80 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : servicesList.length === 0 ? (
        <div className="p-16 text-center bg-card border border-border rounded-lg flex flex-col items-center justify-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
            <Scissors className="w-6 h-6 text-[#D99722]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-foreground">
              No services added yet
            </h3>
            <p className="text-xs text-muted-foreground max-w-sm">
              Click &quot;Add Service&quot; above to create your first service.
            </p>
          </div>
        </div>
      ) : (
        /* Services List */
        <div className="space-y-4 pt-2">
          {servicesList.map((service) => {
            const catObj = typeof service.category === "object" ? service.category : null;
            const categoryName = catObj?.name || "General";
            const categoryImage = catObj?.image;

            return (
              <div
                key={service._id}
                className="bg-card border border-border rounded-lg p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs hover:border-[#D99722]/40 transition-colors"
              >
                {/* Left Info */}
                <div className="flex items-start gap-4 max-w-xl">
                  {categoryImage && (
                    <div className="relative w-16 h-16 rounded-md overflow-hidden bg-secondary border border-border shrink-0">
                      <Image
                        src={categoryImage}
                        alt={categoryName}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-bold text-lg sm:text-xl text-foreground">
                        {service.name}
                      </h3>
                      {service.uid && (
                        <span className="px-2 py-0.5 bg-muted text-muted-foreground text-[10px] font-mono rounded">
                          {service.uid}
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-muted-foreground font-normal leading-relaxed">
                      {service.description}
                    </p>
                    <div className="flex items-center gap-3 pt-1 flex-wrap">
                      <span className="inline-flex items-center gap-1 px-3 py-0.5 bg-secondary border border-border text-muted-foreground text-xs font-medium rounded-full">
                        <Clock className="w-3 h-3 text-[#D99722]" />
                        {service.durationInMinutes} mins
                      </span>
                      {categoryName && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-muted text-muted-foreground text-[11px] rounded-md">
                          <Tag className="w-3 h-3 text-muted-foreground" />
                          {categoryName}
                        </span>
                      )}
                      {Array.isArray(service.requiredResources) &&
                        service.requiredResources.map((res) => (
                          <span
                            key={res}
                            className="inline-flex items-center px-2 py-0.5 bg-[#D99722]/10 text-[#D99722] text-[11px] rounded-md"
                          >
                            {res}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Right Price & Actions */}
                <div className="flex items-center gap-4 sm:gap-6 justify-between sm:justify-end shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border">
                  <div className="font-bold text-2xl sm:text-3xl text-foreground pr-2">
                    ${service.priceInUSD}
                  </div>

                  <button
                    type="button"
                    onClick={() => openForm(service)}
                    className="px-3.5 py-2 rounded bg-secondary hover:bg-secondary/80 text-foreground text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 border border-border"
                  >
                    <Edit2 className="w-3.5 h-3.5 text-foreground" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => handleDelete(service._id)}
                    className="px-3.5 py-2 rounded bg-destructive/10 hover:bg-destructive/20 text-destructive text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SHADCN DIALOG MODAL FOR ADD / EDIT SERVICE */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto bg-card border border-border p-6 sm:p-8 rounded-lg shadow-lg text-card-foreground">
          <DialogHeader className="text-left space-y-1 pb-2">
            <DialogTitle className="font-bold text-xl sm:text-2xl text-foreground">
              {editingService ? "Edit Service" : "Create Service"}
            </DialogTitle>
          </DialogHeader>
          <ServiceForm
            key={editingService?._id || "new"}
            service={editingService}
            showRadius={resolveAccountType(user) === "independent_professional"}
            onSaved={() => setIsModalOpen(false)}
            onCancel={() => setIsModalOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
