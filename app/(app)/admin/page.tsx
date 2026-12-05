import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { getCurrentUser, isAdminEmail } from "@/lib/auth";
import { getAllBookings } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Box office",
};

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || !isAdminEmail(user.email)) notFound();

  const bookings = await getAllBookings();
  return <AdminDashboard bookings={bookings} />;
}
