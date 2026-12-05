import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const params = await searchParams;
  const token = Array.isArray(params.token)
    ? (params.token[0] ?? "")
    : (params.token ?? "");

  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-[420px]">
        <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gold">
          Account recovery
        </p>
        <h1 className="mt-2 font-display text-3xl font-black tracking-tight">
          Choose a new password
        </h1>
        <p className="mt-1.5 text-[12px] leading-relaxed text-mist">
          Pick something at least 8 characters. Resetting signs out every
          device.
        </p>
        <div className="mt-6 rounded-[24px] border border-white/12 bg-panel/85 p-6 backdrop-blur-2xl sm:p-7">
          <ResetPasswordForm token={token} />
        </div>
      </div>
    </main>
  );
}
