import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

import { AppSidebar } from "./app-sidebar";
import { SiteHeader } from "./site-header";

export default function Page() {
  return (
    <SidebarProvider
      style={
        {
          "--sidebar-width": "calc(var(--spacing) * 72)",
          "--header-height": "calc(var(--spacing) * 12)",
        } as React.CSSProperties
      }
    >
      <AppSidebar variant="sidebar" />
      <SidebarInset>
        <SiteHeader />
        <div className="flex flex-1 flex-col">
          <div className="@container/main flex flex-1 flex-col gap-2">
            <div className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6">
              <div className="flex flex-col gap-1">
                <h1 className="text-2xl font-semibold tracking-tight">
                  Documents
                </h1>
                <p className="text-muted-foreground text-sm">
                  Manage your files, reports and shared resources.
                </p>
              </div>
              <div className="grid auto-rows-min gap-4 md:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="bg-muted/50 aspect-video rounded-xl"
                  />
                ))}
              </div>
              <div className="bg-muted/50 flex-1 rounded-xl" />
            </div>
          </div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
