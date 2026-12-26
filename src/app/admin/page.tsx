import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";

export const metadata: Metadata = {
  title: "Admin Studio",
};

export default function AdminPage() {
  return <AdminDashboard />;
}
