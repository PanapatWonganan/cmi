"use client";

import { MessageSquareIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const messages = [
  {
    name: "Ethan Cole",
    avatar: "https://i.pravatar.cc/150?img=32",
    text: "Can you review the deployment notes?",
    time: "2m",
    unread: true,
  },
  {
    name: "Sofia Reyes",
    avatar: "https://i.pravatar.cc/150?img=47",
    text: "The client approved the new layout.",
    time: "18m",
    unread: true,
  },
  {
    name: "Liam Turner",
    avatar: "https://i.pravatar.cc/150?img=56",
    text: "Uploaded the updated brand assets.",
    time: "1h",
    unread: false,
  },
  {
    name: "Ava Nguyen",
    avatar: "https://i.pravatar.cc/150?img=68",
    text: "Thanks for the quick fix!",
    time: "3h",
    unread: false,
  },
];

export function HeaderMessages() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon-sm" />}><MessageSquareIcon /><span className="sr-only">Messages</span></PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-1">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="text-muted-foreground text-xs font-medium">
            Messages
          </span>
          <a href="#" className="text-muted-foreground text-xs hover:underline">
            View all
          </a>
        </div>
        <div className="flex flex-col">
          {messages.map((message) => (
            <button
              key={message.name}
              type="button"
              className="hover:bg-muted/50 flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors"
            >
              <Avatar className="size-7">
                <AvatarImage src={message.avatar} alt={message.name} />
                <AvatarFallback>{message.name.slice(0, 2)}</AvatarFallback>
              </Avatar>
              <div className="grid min-w-0 flex-1">
                <span
                  className={cn(
                    "truncate text-sm",
                    message.unread ? "font-medium" : "text-foreground/80",
                  )}
                >
                  {message.name}
                </span>
                <span className="text-muted-foreground truncate text-xs">
                  {message.text}
                </span>
              </div>
              <span className="text-muted-foreground text-xs">
                {message.time}
              </span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
