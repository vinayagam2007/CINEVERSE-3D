import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-12">
      <div className="w-full max-w-[420px]">
        <p className="text-[9px] font-bold uppercase tracking-[0.3em] text-gold">
          Account recovery
        </p>
        <h1 className="mt-2 font-display text-3xl font-black tracking-tight">
          Forgot your password?
        </h1>
        <p className="mt-1.5 text-[12px] leading-relaxed text-mist">
          Enter your email and we&apos;ll send a single-use reset link.
        </p>
        <div className="mt-6 rounded-[24px] border border-white/12 bg-panel/85 p-6 backdrop-blur-2xl sm:p-7">
          <ForgotPasswordForm />
        </div>
      </div>
    </main>
  );
}
