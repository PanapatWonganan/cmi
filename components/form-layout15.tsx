"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  BuildingIcon,
  CheckIcon,
  CloudUploadIcon,
  CreditCardIcon,
  MailIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type SectionId = "organization" | "members" | "billing";

const sections: { id: SectionId; label: string; icon: LucideIcon }[] = [
  { id: "organization", label: "Organization", icon: BuildingIcon },
  { id: "members", label: "Members", icon: UsersIcon },
  { id: "billing", label: "Billing contact", icon: CreditCardIcon },
];

/* Shared pieces */

function SectionHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
      {children}
    </div>
  );
}

function SaveActions({
  dirty,
  saving,
  saved,
  onCancel,
}: {
  dirty: boolean;
  saving: boolean;
  saved: boolean;
  onCancel: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
      {saved && !dirty ? (
        <span
          className="mr-1 flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400"
          role="status"
        >
          <CheckIcon className="size-4" />
          Changes saved
        </span>
      ) : dirty ? (
        <span className="text-muted-foreground mr-1 text-sm">
          Unsaved changes
        </span>
      ) : null}
      <Button
        type="button"
        variant="outline"
        disabled={!dirty || saving}
        onClick={onCancel}
      >
        Cancel
      </Button>
      <Button type="submit" disabled={!dirty || saving}>
        {saving && <Spinner />}
        {saving ? "Saving" : "Save"}
      </Button>
    </div>
  );
}

function Row({
  id,
  title,
  description,
  invalid,
  children,
}: {
  id?: string;
  title: string;
  description: string;
  invalid?: boolean;
  children: ReactNode;
}) {
  return (
    <Field
      data-invalid={invalid}
      className="grid gap-3 py-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] lg:gap-10"
    >
      <FieldContent className="gap-0.5">
        {id ? (
          <FieldLabel htmlFor={id}>{title}</FieldLabel>
        ) : (
          <FieldTitle>{title}</FieldTitle>
        )}
        <FieldDescription>{description}</FieldDescription>
      </FieldContent>
      <div className="flex max-w-xl min-w-0 flex-col gap-2">{children}</div>
    </Field>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function initialsOf(value: string) {
  const words = value.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return words
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/* Organization */

const TAGLINE_MAX = 140;
const LOGO_TYPES = ["image/svg+xml", "image/png", "image/jpeg", "image/webp"];
const LOGO_MAX_MB = 2;

const brandingOptions = [
  {
    id: "reports",
    label: "Scheduled reports",
    detail: "Cover page of every PDF and CSV export.",
  },
  {
    id: "dashboards",
    label: "Shared dashboards",
    detail: "Header of public and embedded dashboards.",
  },
  {
    id: "digests",
    label: "Email digests",
    detail: "Top of the weekly KPI digest for clients.",
  },
] as const;

const orgSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your organization name.")
    .max(48, "Keep it under 48 characters."),
  slug: z
    .string()
    .trim()
    .min(3, "Use at least 3 characters.")
    .max(32, "Keep it under 32 characters.")
    .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers and dashes."),
  tagline: z
    .string()
    .trim()
    .min(10, "Write at least a short sentence.")
    .max(TAGLINE_MAX, `Keep it under ${TAGLINE_MAX} characters.`),
  logo: z.string().nullable(),
  branding: z.array(z.string()),
});

type OrgValues = z.infer<typeof orgSchema>;

const orgDefaults: OrgValues = {
  name: "Tallyfield Analytics",
  slug: "tallyfield",
  tagline:
    "Revenue and retention dashboards for subscription teams, refreshed every fifteen minutes.",
  logo: null,
  branding: ["reports", "digests"],
};

function OrganizationSection({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [saved, setSaved] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savedLogoName = useRef<string | null>(null);
  const urls = useRef<string[]>([]);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<OrgValues>({
    resolver: zodResolver(orgSchema),
    defaultValues: orgDefaults,
    mode: "onTouched",
  });

  const name = watch("name");
  const tagline = watch("tagline");
  const logo = watch("logo");
  const left = TAGLINE_MAX - tagline.length;

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  useEffect(() => {
    const list = urls.current;
    return () => list.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function pickFile(file: File | undefined) {
    if (!file) return;
    if (!LOGO_TYPES.includes(file.type)) {
      setLogoError("Use an SVG, PNG, JPG or WEBP file.");
      return;
    }
    if (file.size > LOGO_MAX_MB * 1024 * 1024) {
      setLogoError(`That file is over ${LOGO_MAX_MB} MB.`);
      return;
    }
    const url = URL.createObjectURL(file);
    urls.current.push(url);
    setLogoError(null);
    setLogoName(file.name);
    setValue("logo", url, { shouldDirty: true });
  }

  function removeLogo() {
    setValue("logo", null, { shouldDirty: true });
    setLogoName(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  function cancel() {
    reset();
    setLogoError(null);
    if (fileRef.current) fileRef.current.value = "";
    setLogoName(savedLogoName.current);
  }

  async function onSubmit(values: OrgValues) {
    await wait(800);
    savedLogoName.current = values.logo ? logoName : null;
    reset(values);
    setSaved(true);
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <SectionHeader
        title="Organization profile"
        description="How your workspace appears on reports, dashboards and invites."
      >
        <SaveActions
          dirty={isDirty}
          saving={isSubmitting}
          saved={saved}
          onCancel={cancel}
        />
      </SectionHeader>

      <div className="divide-y">
        <Row
          id="org-name"
          title="Public profile"
          description="Name and address clients use to find your workspace."
          invalid={!!errors.name || !!errors.slug}
        >
          <Input
            id="org-name"
            placeholder="Acme Insights"
            aria-invalid={!!errors.name}
            {...register("name")}
          />
          <FieldError errors={[errors.name]} />
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText>app.tallyfield.io/</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="org-slug"
              aria-label="Workspace address"
              placeholder="acme"
              className="!pl-0.5"
              aria-invalid={!!errors.slug}
              {...register("slug")}
            />
          </InputGroup>
          <FieldError errors={[errors.slug]} />
        </Row>

        <Row
          id="org-tagline"
          title="Tagline"
          description="One line shown under your logo on shared dashboards."
          invalid={!!errors.tagline}
        >
          <Textarea
            id="org-tagline"
            rows={3}
            className="min-h-24 resize-none"
            aria-invalid={!!errors.tagline}
            {...register("tagline")}
          />
          <div className="flex items-start justify-between gap-3">
            <FieldError errors={[errors.tagline]} />
            <span
              className={cn(
                "text-muted-foreground ml-auto shrink-0 text-xs tabular-nums",
                left < 0 && "text-destructive",
              )}
            >
              {left >= 0
                ? `${left} characters left`
                : `${-left} over the limit`}
            </span>
          </div>
        </Row>

        <Row
          id="org-logo"
          title="Logo"
          description="Square artwork works best. We crop it to a circle in small spots."
          invalid={!!logoError}
        >
          <Input
            ref={fileRef}
            id="org-logo"
            type="file"
            accept={LOGO_TYPES.join(",")}
            className="hidden"
            onChange={(event) => pickFile(event.target.files?.[0])}
          />
          <div className="grid gap-3 sm:grid-cols-[minmax(0,13rem)_minmax(0,1fr)]">
            <div className="bg-muted/40 flex min-w-0 flex-col justify-between gap-4 rounded-2xl border p-4">
              <span className="text-muted-foreground text-xs font-medium">
                Preview
              </span>
              <div className="flex min-w-0 items-center gap-3">
                <Avatar className="size-10 rounded-xl border">
                  {logo ? (
                    <AvatarImage
                      src={logo}
                      alt="Logo preview"
                      className="rounded-xl object-cover"
                    />
                  ) : (
                    <AvatarFallback className="bg-primary text-primary-foreground rounded-xl text-sm font-semibold">
                      {initialsOf(name)}
                    </AvatarFallback>
                  )}
                </Avatar>
                <span className="min-w-0 truncate font-semibold">
                  {name.trim() || "Your workspace"}
                </span>
              </div>
              {logo ? (
                <div className="flex min-w-0 items-center gap-1">
                  <span className="text-muted-foreground min-w-0 flex-1 truncate text-xs">
                    {logoName}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Remove logo"
                    onClick={removeLogo}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ) : (
                <span className="text-muted-foreground text-xs">
                  Using initials
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                pickFile(event.dataTransfer.files?.[0]);
              }}
              className={cn(
                "hover:bg-muted/50 dark:hover:bg-muted/50 h-auto flex-col gap-3 rounded-2xl border-dashed bg-transparent px-4 py-6 text-center font-normal whitespace-normal",
                dragging && "border-primary bg-muted/50",
                logoError && "border-destructive",
              )}
            >
              <span className="bg-muted flex size-10 items-center justify-center rounded-full border">
                <CloudUploadIcon className="size-4" />
              </span>
              <span className="space-y-1">
                <span className="block text-sm">
                  <span className="font-medium">Click to upload</span>
                  <span className="text-muted-foreground">
                    {" "}
                    or drag and drop
                  </span>
                </span>
                <span className="text-muted-foreground block text-xs">
                  SVG, PNG, JPG or WEBP up to {LOGO_MAX_MB} MB
                </span>
              </span>
            </Button>
          </div>
          {logoError && <FieldError>{logoError}</FieldError>}
        </Row>

        <Row
          title="Branding"
          description="Pick where your logo replaces the Tallyfield mark."
        >
          <Controller
            control={control}
            name="branding"
            render={({ field }) => (
              <FieldGroup className="gap-4">
                {brandingOptions.map((option) => {
                  const checked = field.value.includes(option.id);
                  return (
                    <Field key={option.id} orientation="horizontal">
                      <Checkbox
                        id={`org-brand-${option.id}`}
                        checked={checked}
                        onCheckedChange={(value) =>
                          field.onChange(
                            value
                              ? [...field.value, option.id]
                              : field.value.filter(
                                  (item) => item !== option.id,
                                ),
                          )
                        }
                      />
                      <FieldContent className="gap-0.5">
                        <FieldLabel htmlFor={`org-brand-${option.id}`}>
                          {option.label}
                        </FieldLabel>
                        <FieldDescription>{option.detail}</FieldDescription>
                      </FieldContent>
                    </Field>
                  );
                })}
              </FieldGroup>
            )}
          />
        </Row>
      </div>
    </form>
  );
}

/* Members */

type Role = "owner" | "admin" | "analyst" | "viewer";

const roleLabels: Record<Role, string> = {
  owner: "Owner",
  admin: "Admin",
  analyst: "Analyst",
  viewer: "Viewer",
};

const SEATS = 8;

type Member = { email: string; name: string; role: Role; pending?: boolean };

const initialMembers: Member[] = [
  { email: "priya@tallyfield.io", name: "Priya Raman", role: "owner" },
  { email: "marcus@tallyfield.io", name: "Marcus Hale", role: "admin" },
  { email: "lena@tallyfield.io", name: "Lena Fischer", role: "analyst" },
  {
    email: "tomas@northpier.com",
    name: "Tomas Ortega",
    role: "viewer",
    pending: true,
  },
];

const inviteSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter an email address.")
    .email("That email does not look right."),
  role: z.enum(["admin", "analyst", "viewer"]),
});

type InviteValues = z.infer<typeof inviteSchema>;

function MembersSection() {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "analyst" },
  });

  async function onInvite(values: InviteValues) {
    const email = values.email.toLowerCase();
    if (members.some((member) => member.email === email)) {
      setError("email", {
        message: "This person is already in the workspace.",
      });
      return;
    }
    if (members.length >= SEATS) {
      setError("email", {
        message: "All seats are taken. Remove someone or upgrade.",
      });
      return;
    }
    await wait(600);
    setMembers((list) => [
      ...list,
      { email, name: email.split("@")[0], role: values.role, pending: true },
    ]);
    setNotice(`Invite sent to ${email}.`);
    reset({ email: "", role: values.role });
  }

  function changeRole(email: string, role: Role) {
    setMembers((list) =>
      list.map((member) =>
        member.email === email ? { ...member, role } : member,
      ),
    );
  }

  function remove(email: string) {
    setMembers((list) => list.filter((member) => member.email !== email));
    setNotice(`${email} was removed.`);
  }

  return (
    <div>
      <SectionHeader
        title="Members"
        description="Invite teammates and clients, and decide what they can change."
      >
        <Badge variant="secondary" className="self-start">
          {members.length} of {SEATS} seats used
        </Badge>
      </SectionHeader>

      <form
        noValidate
        onSubmit={handleSubmit(onInvite)}
        className="border-b py-6"
      >
        <Field data-invalid={!!errors.email}>
          <FieldLabel htmlFor="invite-email">Invite by email</FieldLabel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <InputGroup className="sm:flex-1">
              <InputGroupAddon>
                <MailIcon />
              </InputGroupAddon>
              <InputGroupInput
                id="invite-email"
                type="email"
                placeholder="name@company.com"
                aria-invalid={!!errors.email}
                {...register("email", { onChange: () => setNotice(null) })}
              />
            </InputGroup>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger
                    aria-label="Role for the invite"
                    className="w-full sm:w-36"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="analyst">Analyst</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? <Spinner /> : <UserPlusIcon />}
              Invite
            </Button>
          </div>
          {errors.email ? (
            <FieldError errors={[errors.email]} />
          ) : notice ? (
            <p
              role="status"
              className="flex items-center gap-1.5 text-sm text-green-600 dark:text-green-400"
            >
              <CheckIcon className="size-4" />
              {notice}
            </p>
          ) : (
            <FieldDescription>
              Viewers can open dashboards but cannot edit queries.
            </FieldDescription>
          )}
        </Field>
      </form>

      <ul className="divide-y">
        {members.map((member) => (
          <li
            key={member.email}
            className="flex flex-wrap items-center gap-3 py-4"
          >
            <Avatar className="size-9">
              <AvatarFallback className="text-xs font-medium">
                {initialsOf(member.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-medium">
                  {member.name}
                </span>
                {member.pending && <Badge variant="outline">Pending</Badge>}
              </div>
              <p className="text-muted-foreground truncate text-sm">
                {member.email}
              </p>
            </div>
            <div className="flex w-full items-center gap-2 pl-12 sm:w-auto sm:pl-0">
              {member.role === "owner" ? (
                <span className="text-muted-foreground w-full px-3 text-sm sm:w-32">
                  Owner
                </span>
              ) : (
                <Select
                  value={member.role}
                  onValueChange={(value) =>
                    changeRole(member.email, value as Role)
                  }
                >
                  <SelectTrigger
                    size="sm"
                    aria-label={`Role for ${member.name}`}
                    className="w-full sm:w-32"
                  >
                    <SelectValue>{roleLabels[member.role]}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="analyst">Analyst</SelectItem>
                    <SelectItem value="viewer">Viewer</SelectItem>
                  </SelectContent>
                </Select>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${member.name}`}
                disabled={member.role === "owner"}
                onClick={() => remove(member.email)}
              >
                <Trash2Icon />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Billing contact */

const countries = [
  { value: "us", label: "United States" },
  { value: "ca", label: "Canada" },
  { value: "gb", label: "United Kingdom" },
  { value: "de", label: "Germany" },
  { value: "nl", label: "Netherlands" },
  { value: "au", label: "Australia" },
] as const;

const billingSchema = z.object({
  contact: z.string().trim().min(2, "Enter who receives invoices."),
  email: z
    .string()
    .trim()
    .min(1, "Enter a billing email.")
    .email("That email does not look right."),
  country: z.string().min(1, "Choose a country."),
  taxId: z
    .string()
    .trim()
    .regex(/^$|^[A-Z0-9-]{6,20}$/i, "Use 6 to 20 letters, numbers or dashes."),
});

type BillingValues = z.infer<typeof billingSchema>;

const billingDefaults: BillingValues = {
  contact: "Priya Raman",
  email: "",
  country: "",
  taxId: "",
};

function BillingSection({
  onDirtyChange,
}: {
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [saved, setSaved] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<BillingValues>({
    resolver: zodResolver(billingSchema),
    defaultValues: billingDefaults,
    mode: "onTouched",
  });

  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  async function onSubmit(values: BillingValues) {
    await wait(800);
    reset(values);
    setSaved(true);
  }

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)}>
      <SectionHeader
        title="Billing contact"
        description="Invoices and payment receipts go to this person."
      >
        <SaveActions
          dirty={isDirty}
          saving={isSubmitting}
          saved={saved}
          onCancel={() => reset()}
        />
      </SectionHeader>

      <div className="divide-y">
        <Row
          id="bill-contact"
          title="Contact name"
          description="Printed on every invoice."
          invalid={!!errors.contact}
        >
          <Input
            id="bill-contact"
            aria-invalid={!!errors.contact}
            {...register("contact")}
          />
          <FieldError errors={[errors.contact]} />
        </Row>
        <Row
          id="bill-email"
          title="Billing email"
          description="A shared inbox like finance@ works well."
          invalid={!!errors.email}
        >
          <InputGroup>
            <InputGroupAddon>
              <MailIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="bill-email"
              type="email"
              placeholder="finance@company.com"
              aria-invalid={!!errors.email}
              {...register("email")}
            />
          </InputGroup>
          <FieldError errors={[errors.email]} />
        </Row>
        <Row
          id="bill-country"
          title="Country"
          description="Sets currency and tax rules."
          invalid={!!errors.country}
        >
          <Controller
            control={control}
            name="country"
            render={({ field, fieldState }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  field.onBlur();
                }}
              >
                <SelectTrigger
                  id="bill-country"
                  className="w-full"
                  aria-invalid={fieldState.invalid}
                >
                  <SelectValue placeholder="Select a country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((country) => (
                    <SelectItem key={country.value} value={country.value}>
                      {country.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError errors={[errors.country]} />
        </Row>
        <Row
          id="bill-tax"
          title="Tax ID"
          description="Optional. Added to invoices for VAT or GST."
          invalid={!!errors.taxId}
        >
          <Input
            id="bill-tax"
            placeholder="NL123456789B01"
            aria-invalid={!!errors.taxId}
            {...register("taxId")}
          />
          <FieldError errors={[errors.taxId]} />
        </Row>
      </div>
    </form>
  );
}

/* Page */

export default function WorkspaceSettingsForm() {
  const [active, setActive] = useState<SectionId>("organization");
  const [dirty, setDirty] = useState<Record<SectionId, boolean>>({
    organization: false,
    members: false,
    billing: false,
  });

  const orgDirty = useCallback(
    (value: boolean) => setDirty((d) => ({ ...d, organization: value })),
    [],
  );
  const billingDirty = useCallback(
    (value: boolean) => setDirty((d) => ({ ...d, billing: value })),
    [],
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="space-y-1 border-b pb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Workspace settings
        </h1>
        <p className="text-muted-foreground text-sm">
          Manage Tallyfield Analytics, its people and its invoices.
        </p>
      </div>

      <Tabs
        value={active}
        onValueChange={(value) => setActive(value as SectionId)}
        orientation="vertical"
        className="grid gap-6 pt-6 md:grid-cols-[12rem_minmax(0,1fr)] md:gap-10 md:pt-8"
      >
        <div className="md:hidden">
          <Select
            value={active}
            onValueChange={(value) => setActive(value as SectionId)}
          >
            <SelectTrigger aria-label="Settings section" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sections.map((section) => (
                <SelectItem key={section.id} value={section.id}>
                  <section.icon />
                  {section.label}
                  {dirty[section.id] && (
                    <span className="text-muted-foreground text-xs">
                      Unsaved
                    </span>
                  )}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <TabsList
          aria-label="Settings sections"
          className="hidden h-fit! w-full items-stretch gap-1 rounded-none bg-transparent p-0 md:flex"
        >
          {sections.map((section) => (
            <TabsTrigger
              key={section.id}
              value={section.id}
              className="text-muted-foreground hover:bg-muted data-[state=active]:bg-muted data-[state=active]:text-foreground dark:data-[state=active]:bg-muted flex-none justify-start gap-2.5 rounded-xl px-3 py-2 dark:data-[state=active]:border-transparent"
            >
              <section.icon />
              <span className="flex-1 text-left">{section.label}</span>
              {dirty[section.id] && (
                <span
                  className="bg-primary size-1.5 rounded-full"
                  aria-label="Unsaved changes"
                />
              )}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="min-w-0">
          <TabsContent
            value="organization"
            keepMounted
            className="text-base data-[state=inactive]:hidden"
          >
            <OrganizationSection onDirtyChange={orgDirty} />
          </TabsContent>
          <TabsContent
            value="members"
            keepMounted
            className="text-base data-[state=inactive]:hidden"
          >
            <MembersSection />
          </TabsContent>
          <TabsContent
            value="billing"
            keepMounted
            className="text-base data-[state=inactive]:hidden"
          >
            <BillingSection onDirtyChange={billingDirty} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
