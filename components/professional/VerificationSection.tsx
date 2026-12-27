"use client";

import { useRef, useState } from "react";
import { CheckCircle2, Clock, FileText, Loader2, ShieldCheck, Upload, XCircle } from "lucide-react";
import { toast } from "sonner";
import {
  useGetMyVerificationQuery,
  useUploadVerificationDocumentMutation,
} from "@/features/verification/verificationApi";
import { getErrorMessage } from "@/utils/getErrorMessage";

type DocumentType = "license" | "government_id" | "insurance";

interface VerificationDocument {
  _id: string;
  type: DocumentType;
  fileName?: string;
  documentNumber?: string;
  expiresAt?: string;
  uploadedAt?: string;
}

const DOCUMENTS: { type: DocumentType; label: string; hint: string }[] = [
  { type: "license", label: "Professional license", hint: "Your current license or certificate to practise." },
  { type: "government_id", label: "Government ID", hint: "Passport, national ID or driving licence." },
  { type: "insurance", label: "Liability insurance", hint: "Proof of valid professional insurance." },
];

const STATUS: Record<string, { label: string; text: string; className: string; icon: typeof Clock }> = {
  not_submitted: {
    label: "Not submitted",
    text: "Upload all three documents to send your account for review.",
    className: "border-border bg-accent/40",
    icon: ShieldCheck,
  },
  pending: {
    label: "Under review",
    text: "Our team is checking your documents. We will notify you when it is done.",
    className: "border-amber-500/30 bg-amber-500/5",
    icon: Clock,
  },
  approved: {
    label: "Verified",
    text: "Your documents are approved.",
    className: "border-emerald-500/30 bg-emerald-500/5",
    icon: CheckCircle2,
  },
  rejected: {
    label: "Not approved",
    text: "Please replace the documents below.",
    className: "border-destructive/30 bg-destructive/5",
    icon: XCircle,
  },
};

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPTED = ["application/pdf", "image/jpeg", "image/png"];

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });

export default function VerificationSection() {
  const { data, isLoading, isError, refetch } = useGetMyVerificationQuery(undefined);
  const verification = data?.data;
  const status = STATUS[verification?.status || "not_submitted"] || STATUS.not_submitted;
  const documents: VerificationDocument[] = verification?.documents || [];
  const StatusIcon = status.icon;

  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-3">
        <h2 className="text-xl sm:text-2xl font-bold text-foreground">Verification</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Verification may be required before you can rent a workspace. Your files are stored encrypted and
          only our review team can open them.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-lg bg-accent" />
          ))}
        </div>
      ) : isError ? (
        <p className="text-sm text-muted-foreground">
          Your verification status could not be loaded.{" "}
          <button type="button" onClick={() => refetch()} className="text-primary font-semibold hover:underline cursor-pointer">
            Try again
          </button>
        </p>
      ) : (
        <>
          <div className={`p-4 rounded-lg border flex items-start gap-3 ${status.className}`}>
            <StatusIcon className="w-5 h-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-foreground">{status.label}</p>
              <p className="text-xs text-muted-foreground">{status.text}</p>
              {verification?.status === "rejected" && verification.reason && (
                <p className="text-xs text-foreground mt-1">Reason: {verification.reason}</p>
              )}
            </div>
          </div>

          <div className="space-y-3">
            {DOCUMENTS.map((item) => (
              <DocumentRow
                key={item.type}
                {...item}
                current={documents.find((doc) => doc.type === item.type)}
                isApproved={verification?.status === "approved"}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function DocumentRow({
  type,
  label,
  hint,
  current,
  isApproved,
}: {
  type: DocumentType;
  label: string;
  hint: string;
  current?: VerificationDocument;
  isApproved: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [documentNumber, setDocumentNumber] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [upload, { isLoading }] = useUploadVerificationDocumentMutation();

  const pickFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = "";
    if (!picked) return;
    if (!ACCEPTED.includes(picked.type)) {
      toast.error("Please choose a PDF, JPG or PNG file");
      return;
    }
    if (picked.size > MAX_BYTES) {
      toast.error("The file must be 10 MB or smaller");
      return;
    }
    setDocumentNumber(current?.documentNumber || "");
    setExpiresAt(current?.expiresAt?.slice(0, 10) || "");
    setFile(picked);
  };

  const submit = async () => {
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    body.append("type", type);
    if (documentNumber.trim()) body.append("documentNumber", documentNumber.trim());
    if (expiresAt) body.append("expiresAt", new Date(`${expiresAt}T00:00:00.000Z`).toISOString());
    try {
      await upload(body).unwrap();
      toast.success(`${label} uploaded`);
      setFile(null);
    } catch (err: any) {
      toast.error(getErrorMessage(err, "The document could not be uploaded"));
    }
  };

  const fieldClass =
    "w-full bg-background border border-border rounded-sm px-3 py-2 text-xs sm:text-sm text-foreground outline-none focus:ring-1 focus:ring-primary";

  return (
    <div className="p-4 rounded-lg border border-border space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <FileText className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">{label}</p>
            {current ? (
              <p className="text-xs text-muted-foreground truncate">
                {current.fileName}
                {current.uploadedAt && ` · uploaded ${formatDate(current.uploadedAt)}`}
                {current.expiresAt && ` · expires ${formatDate(current.expiresAt)}`}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">{hint} PDF, JPG or PNG, up to 10 MB.</p>
            )}
          </div>
        </div>
        <input ref={inputRef} type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={pickFile} className="hidden" />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="px-4 py-2 rounded-sm border border-border hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Upload className="w-3.5 h-3.5" /> {current ? "Replace" : "Choose file"}
        </button>
      </div>

      {file && (
        <div className="p-3 rounded-md bg-accent/40 border border-border space-y-3">
          <p className="text-xs text-foreground truncate">Selected: {file.name}</p>
          {isApproved && (
            <p className="text-xs text-amber-600">Replacing a document sends your account back for review.</p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs font-semibold text-foreground">
              <span>Document number (optional)</span>
              <input value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} className={fieldClass} />
            </label>
            <label className="space-y-1 text-xs font-semibold text-foreground">
              <span>Expiry date (optional)</span>
              <input
                type="date"
                min={new Date().toISOString().slice(0, 10)}
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={submit}
              className="px-4 py-2 rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Upload
            </button>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => setFile(null)}
              className="px-4 py-2 rounded-sm border border-border text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
