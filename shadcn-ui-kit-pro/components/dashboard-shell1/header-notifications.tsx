"use client";

import {
  BellIcon,
  CheckCircle2Icon,
  FileTextIcon,
  UserPlusIcon,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const notifications: {
  title: string;
  time: string;
  icon: LucideIcon;
  unread: boolean;
}[] = [
  {
    title: "Maya Patel joined the Design workspace",
    time: "5m",
    icon: UserPlusIcon,
    unread: true,
  },
  {
    title: "Monthly usage report is ready",
    time: "42m",
    icon: FileTextIcon,
    unread: true,
  },
  {
    title: "Production build v2.4.1 is live",
    time: "2h",
    icon: CheckCircle2Icon,
    unread: false,
  },
];

export function HeaderNotifications() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon-sm" className="relative" />}><BellIcon /><span className="bg-primary absolute top-1.5 right-1.5 size-1.5 rounded-full" /><span className="sr-only">Notifications</span></PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-1">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="text-muted-foreground text-xs font-medium">
            Notifications
          </span>
          <a href="#" className="text-muted-foreground text-xs hover:underline">
            Mark all as read
          </a>
        </div>
        <div className="flex flex-col">
          {notifications.map((notification) => (
            <button
              key={notification.title}
              type="button"
              className="hover:bg-muted/50 flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors"
            >
              <notification.icon className="text-muted-foreground size-4 shrink-0" />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  notification.unread ? "font-medium" : "text-foreground/80",
                )}
              >
                {notification.title}
              </span>
              <span className="text-muted-foreground text-xs">
                {notification.time}
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
