import { redirect } from "next/navigation";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { Footer } from "@/components/Footer";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Nav } from "@/components/Nav";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <AuthProvider user={user} isAdmin={isAdminEmail(user.email)}>
      <Nav />
      <main className="flex-1">{children}</main>
      <Footer />
      <InstallPrompt />
    </AuthProvider>
  );
}
