"use client";

import * as React from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  Building2Icon,
  ClipboardListIcon,
  CornerDownLeftIcon,
  FileSearchIcon,
  FileTextIcon,
  ImageIcon,
  MailIcon,
  PanelTopIcon,
  SettingsIcon,
  SquareCheckIcon,
  UserRoundIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";

type Action = {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  context?: string;
  shortcut: string;
};

const viewActions: Action[] = [
  {
    icon: MailIcon,
    label: "Compose message",
    context: "For selection",
    shortcut: "E",
  },
];

const contactActions: Action[] = [
  { icon: ImageIcon, label: "New layout", context: "People", shortcut: "⌘V" },
  {
    icon: PanelTopIcon,
    label: "New field",
    context: "Every person",
    shortcut: "⌘K",
  },
];

const quickActions: Action[] = [
  { icon: FileSearchIcon, label: "Find entries", shortcut: "/" },
  { icon: SquareCheckIcon, label: "New to-do", shortcut: "T" },
  { icon: FileTextIcon, label: "Write memo", shortcut: "N" },
  { icon: SettingsIcon, label: "Go to team preferences", shortcut: "⇧S" },
  { icon: Building2Icon, label: "New organization", shortcut: "C" },
  { icon: UserRoundIcon, label: "New contact", shortcut: "P" },
  { icon: ClipboardListIcon, label: "Attach to list", shortcut: "L" },
];

function ActionRow({ action }: { action: Action }) {
  return (
    <CommandItem className="gap-3 py-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
        <action.icon className="text-muted-foreground" />
      </span>
      <span>{action.label}</span>
      {action.context && (
        <span className="text-muted-foreground font-normal">
          {action.context}
        </span>
      )}
      <CommandShortcut>
        <kbd className="flex h-7 min-w-7 items-center justify-center rounded-lg border px-1.5 text-sm">
          {action.shortcut}
        </kbd>
      </CommandShortcut>
    </CommandItem>
  );
}

export default function QuickActionsCommandDialog() {
  const [open, setOpen] = React.useState(true);

  return (
    <div className="flex h-screen w-full items-center justify-center px-4">
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-8">
        <Button variant="outline" onClick={() => setOpen(true)}>
          Browse fast commands
        </Button>
        <CommandDialog
          open={open}
          onOpenChange={setOpen}
          title="Fast commands"
          description="Browse fast commands and entries"
          className="top-1/2 -translate-y-1/2 sm:max-w-2xl"
        >
          {/* Base UI CommandDialog does not add the cmdk root itself. */}
          <Command>
            <CommandInput placeholder="Type to find commands and entries..." />
            <CommandList className="max-h-96">
              <CommandEmpty>Nothing matched here.</CommandEmpty>
              <CommandGroup heading="People view">
                {viewActions.map((action) => (
                  <ActionRow key={action.label} action={action} />
                ))}
              </CommandGroup>
              <CommandGroup heading="People">
                {contactActions.map((action) => (
                  <ActionRow key={action.label} action={action} />
                ))}
              </CommandGroup>
              <CommandGroup heading="Fast commands">
                {quickActions.map((action) => (
                  <ActionRow key={action.label} action={action} />
                ))}
              </CommandGroup>
            </CommandList>
            <div className="flex items-center justify-between border-t bg-muted/30 p-3">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <kbd className="flex size-7 items-center justify-center rounded-lg border bg-background">
                  <ArrowUpIcon className="size-3.5" />
                </kbd>
                <kbd className="flex size-7 items-center justify-center rounded-lg border bg-background">
                  <ArrowDownIcon className="size-3.5" />
                </kbd>
                Move around
              </div>
              <Button onClick={() => setOpen(false)}>
                Compose message
                <CornerDownLeftIcon />
              </Button>
            </div>
          </Command>
        </CommandDialog>
      </div>
    </div>
  );
}
