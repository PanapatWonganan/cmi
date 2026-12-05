"use client";

import * as React from "react";
import {
  ChartColumnIcon,
  FileTextIcon,
  FolderIcon,
  LayoutDashboardIcon,
  SearchIcon,
  SettingsIcon,
  UsersIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";

export function HeaderSearch() {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)}>
        <SearchIcon />
        <span className="sr-only">Search</span>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Search"
        description="Search pages, documents and settings"
      >
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            <CommandItem onSelect={() => setOpen(false)}>
              <LayoutDashboardIcon />
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              <ChartColumnIcon />
              <span>Analytics</span>
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              <FolderIcon />
              <span>Projects</span>
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              <UsersIcon />
              <span>Team</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Documents">
            <CommandItem onSelect={() => setOpen(false)}>
              <FileTextIcon />
              <span>Q3 Revenue Report</span>
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              <FileTextIcon />
              <span>Onboarding Checklist</span>
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              <FileTextIcon />
              <span>Brand Guidelines</span>
            </CommandItem>
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Settings">
            <CommandItem onSelect={() => setOpen(false)}>
              <SettingsIcon />
              <span>General Settings</span>
              <CommandShortcut>⌘S</CommandShortcut>
            </CommandItem>
            <CommandItem onSelect={() => setOpen(false)}>
              <UsersIcon />
              <span>Manage Members</span>
              <CommandShortcut>⌘M</CommandShortcut>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
