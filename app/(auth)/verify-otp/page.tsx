import { Suspense } from "react";
import VerifyEmailForm from "../verify-email/VerifyEmailForm";

// Same step as /verify-email: accounts are verified with a code sent by email.
export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div className="text-center py-10">Loading verification...</div>}>
      <VerifyEmailForm />
    </Suspense>
  );
}
