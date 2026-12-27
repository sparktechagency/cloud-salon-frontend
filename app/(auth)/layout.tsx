import Navbar from "@/components/shared/navbar";
import Link from "next/link";
import Image from "next/image";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-20 h-dvh max-h-dvh overflow-hidden flex flex-col bg-background text-foreground transition-colors duration-200">
      <Navbar />
      <div className="flex-1 w-full grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-1 min-h-0 overflow-hidden">
        {/* Left Visual Banner (Desktop only) */}
        <div className="hidden lg:block lg:col-span-6 relative bg-zinc-950 overflow-hidden h-full min-h-0">
          <Link href="/" className="relative block w-full h-full" title="Back to home">
            <Image
              src="/images/auth/image.png"
              alt="The Cloud Salon"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-top"
            />
          </Link>
        </div>

        {/* Right Form Container */}
        <div className="lg:col-span-6 p-5 sm:p-8 lg:p-10 flex flex-col bg-background h-full min-h-0 overflow-y-auto">
          <div className="my-auto w-full">{children}</div>
        </div>
      </div>
    </div>
  );
}

