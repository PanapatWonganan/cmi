"use client";

import * as React from "react";
import {
  BarChart3Icon,
  FolderIcon,
  HelpCircleIcon,
  LayoutDashboardIcon,
  ListChecksIcon,
  SearchIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

import { NavMain } from "./nav-main";
import { NavProjects } from "./nav-projects";
import { NavSecondary } from "./nav-secondary";

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "#",
      icon: LayoutDashboardIcon,
    },
    {
      title: "Lifecycle",
      url: "#",
      icon: ListChecksIcon,
    },
    {
      title: "Analytics",
      url: "#",
      icon: BarChart3Icon,
    },
    {
      title: "Projects",
      url: "#",
      icon: FolderIcon,
    },
    {
      title: "Team",
      url: "#",
      icon: UsersIcon,
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "#",
      icon: SettingsIcon,
    },
    {
      title: "Get Help",
      url: "#",
      icon: HelpCircleIcon,
    },
    {
      title: "Search",
      url: "#",
      icon: SearchIcon,
    },
  ],
  projects: [
    { name: "Design System", url: "#", progress: 72, color: "text-chart-1" },
    { name: "API Integration", url: "#", progress: 45, color: "text-chart-2" },
    { name: "Mobile App", url: "#", progress: 88, color: "text-chart-3" },
    {
      name: "Analytics Dashboard",
      url: "#",
      progress: 30,
      color: "text-chart-4",
    },
    { name: "Auth Module", url: "#", progress: 60, color: "text-chart-5" },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="data-[slot=sidebar-menu-button]:p-1.5!" render={<a href="#" />}><img
                                        src="https://shadcnuikit.com/logo.png"
                                        alt="Shadcn UI Kit"
                                        className="size-5 rounded-md"
                                      /><span className="text-base font-semibold">Shadcn UI Kit</span></SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavProjects projects={data.projects} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
    </Sidebar>
  );
}
