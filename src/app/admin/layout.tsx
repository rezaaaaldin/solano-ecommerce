import type { Metadata } from "next";
import { AdminShell } from "@/components/admin/AdminShell";

export const metadata: Metadata = {
  title: "SOLANO Ops — Live Back-Office Indonesia",
  description:
    "Portal operasional internal SOLANO untuk manajemen order, support inbox, stok Drop 01, dan peta distribusi Nusantara.",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <AdminShell>{children}</AdminShell>;
}
