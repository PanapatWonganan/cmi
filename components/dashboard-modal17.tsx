"use client";

import * as React from "react";
import { BadgeCheckIcon, SearchIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const members = [
  {
    id: "amelia",
    name: "Sofia Lindqvist",
    email: "s.lindqvist@example.org",
    avatar: `https://i.pravatar.cc/150?img=4`,
    role: "owner",
    isVerified: false,
  },
  {
    id: "daniel",
    name: "Marcus Whitfield",
    email: "marcuswhitfield@example.org",
    avatar: "",
    role: "editor",
    isVerified: false,
  },
  {
    id: "noah",
    name: "Liam Okonkwo",
    email: "liam@example.org",
    avatar: `https://i.pravatar.cc/150?img=9`,
    role: "viewer",
    isVerified: true,
  },
] as const;

type Role = "editor" | "viewer";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("");
}

export default function WorkspaceMembersDialog() {
  const [open, setOpen] = React.useState(true);
  const [query, setQuery] = React.useState("");
  const [roles, setRoles] = React.useState<Record<string, Role>>(
    Object.fromEntries(
      members
        .filter((member) => member.role !== "owner")
        .map((member) => [member.id, member.role as Role]),
    ),
  );

  const filteredMembers = members.filter(
    (member) =>
      member.name.toLowerCase().includes(query.toLowerCase()) ||
      member.email.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="flex h-screen w-full items-center justify-center px-4">
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-8">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="outline" />}>View team roster</DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-lg">Team</DialogTitle>
              <DialogDescription>
                Control which people can enter this space
              </DialogDescription>
            </DialogHeader>

            <div className="flex min-w-0 items-center gap-2">
              <InputGroup className="min-w-0 flex-1">
                <InputGroupAddon>
                  <SearchIcon className="size-4" />
                </InputGroupAddon>
                <InputGroupInput
                  className="min-w-0"
                  placeholder="Find by name or email address"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </InputGroup>
              <Button className="shrink-0">Add user</Button>
            </div>

            <div className="flex min-w-0 flex-col gap-1">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar>
                      <AvatarImage src={member.avatar} alt={member.name} />
                      <AvatarFallback>
                        {getInitials(member.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-medium">
                        <span className="min-w-0 truncate">{member.name}</span>
                        {member.isVerified && (
                          <BadgeCheckIcon className="size-4 shrink-0 fill-primary text-primary-foreground" />
                        )}
                      </p>
                      <p className="text-muted-foreground truncate text-sm">
                        {member.email}
                      </p>
                    </div>
                  </div>

                  {member.role === "owner" ? (
                    <span className="text-muted-foreground shrink-0 px-3 text-sm">
                      Creator
                    </span>
                  ) : (
                    <Select
                      value={roles[member.id]}
                      onValueChange={(value) =>
                        setRoles((prev) => ({
                          ...prev,
                          [member.id]: value as Role,
                        }))
                      }
                    >
                      <SelectTrigger className="w-[110px] shrink-0 border-none shadow-none">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="editor">Can edit</SelectItem>
                        <SelectItem value="viewer">Can view</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                </div>
              ))}
              {filteredMembers.length === 0 && (
                <p className="text-muted-foreground py-6 text-center text-sm">
                  Nobody matches that.
                </p>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
