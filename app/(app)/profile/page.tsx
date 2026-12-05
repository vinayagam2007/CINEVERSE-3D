import type { Metadata } from "next";
import { ProfileExperience } from "@/components/ProfileExperience";
import { getCurrentUser } from "@/lib/auth";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Profile",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) notFound();
  return <ProfileExperience user={user} />;
}
