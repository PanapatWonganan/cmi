import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AdminSidebar } from "@/components/admin/app-sidebar";
import { AuthProvider } from "@/components/admin/auth";
import { AdminHeader } from "@/components/admin/site-header";

export const metadata = { title: "หลังบ้าน · แดชบอร์ด" };

export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AdminSidebar variant="sidebar" />
      <SidebarInset className="bg-canvas">
        <AuthProvider>
          <AdminHeader />
          {children}
        </AuthProvider>
      </SidebarInset>
    </SidebarProvider>
  );
}
