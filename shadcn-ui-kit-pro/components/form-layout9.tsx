"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  BriefcaseIcon,
  CheckIcon,
  FolderPlusIcon,
  PlusIcon,
  XIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";

const engagements = [
  {
    value: "website",
    title: "Website build",
    detail: "Sitemap, design system and launch.",
  },
  {
    value: "brand",
    title: "Brand refresh",
    detail: "Identity, voice and asset library.",
  },
  {
    value: "retainer",
    title: "Monthly retainer",
    detail: "Ongoing sprints with a fixed crew.",
  },
] as const;

const budgets = [
  { value: "s", label: "$10k to $25k" },
  { value: "m", label: "$25k to $60k" },
  { value: "l", label: "$60k to $120k" },
  { value: "xl", label: "Over $120k" },
] as const;

const kickoffs = [
  { value: "week", label: "This week" },
  { value: "month", label: "Within a month" },
  { value: "quarter", label: "Next quarter" },
] as const;

const templates = [
  { value: "sprint", label: "Two week sprints" },
  { value: "phased", label: "Discovery, design, build" },
  { value: "blank", label: "Start from blank" },
] as const;

const BRIEF_MAX = 280;

const projectSchema = z.object({
  projectName: z.string().trim().min(2, "Give the project a name."),
  slug: z
    .string()
    .trim()
    .min(1, "Choose a portal address.")
    .min(3, "Use at least 3 characters.")
    .max(32, "Keep it under 32 characters.")
    .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers and dashes."),
  engagement: z.enum(["website", "brand", "retainer"]),
  budget: z.string().min(1, "Pick a budget range."),
  kickoff: z.enum(["week", "month", "quarter"]),
  template: z.enum(["sprint", "phased", "blank"]),
  stakeholders: z
    .array(z.string())
    .min(1, "Add at least one client stakeholder.")
    .max(6, "Up to 6 stakeholders for now."),
  weeklyDigest: z.boolean(),
  brief: z
    .string()
    .max(BRIEF_MAX, `Keep the brief under ${BRIEF_MAX} characters.`),
});

type ProjectValues = z.infer<typeof projectSchema>;

const defaultValues: ProjectValues = {
  projectName: "",
  slug: "",
  engagement: "website",
  budget: "",
  kickoff: "month",
  template: "phased",
  stakeholders: ["Ines Okafor"],
  weeklyDigest: true,
  brief: "",
};

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

function labelOf<T extends { value: string; label: string }>(
  list: readonly T[],
  value: string,
) {
  return list.find((item) => item.value === value)?.label;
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
  children: React.ReactNode;
}) {
  return (
    <Field
      data-invalid={invalid}
      className="grid gap-3 py-5 first:pt-0 last:pb-0 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-8"
    >
      <FieldContent className="gap-0.5">
        {id ? (
          <FieldLabel htmlFor={id}>{title}</FieldLabel>
        ) : (
          <FieldTitle>{title}</FieldTitle>
        )}
        <FieldDescription>{description}</FieldDescription>
      </FieldContent>
      <div className="flex min-w-0 flex-col gap-2">{children}</div>
    </Field>
  );
}

export default function ClientProjectForm() {
  const [created, setCreated] = useState<ProjectValues | null>(null);
  const [draft, setDraft] = useState("");
  const slugEdited = useRef(false);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues,
    mode: "onTouched",
  });

  const engagement = watch("engagement");
  const budget = watch("budget");
  const stakeholders = watch("stakeholders");
  const brief = watch("brief");

  const nameField = register("projectName", {
    onChange: (event) => {
      if (!slugEdited.current) {
        setValue("slug", toSlug(event.target.value), {
          shouldValidate: !!errors.slug,
        });
      }
    },
  });
  const slugField = register("slug", {
    onChange: () => {
      slugEdited.current = true;
    },
  });

  function addStakeholder() {
    const name = draft.trim().replace(/,$/, "");
    if (!name) return;
    if (
      !stakeholders.some((item) => item.toLowerCase() === name.toLowerCase())
    ) {
      setValue("stakeholders", [...stakeholders, name], {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
    setDraft("");
  }

  function removeStakeholder(name: string) {
    setValue(
      "stakeholders",
      stakeholders.filter((item) => item !== name),
      { shouldDirty: true, shouldValidate: true },
    );
  }

  function onStakeholderKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addStakeholder();
    } else if (event.key === "Backspace" && !draft && stakeholders.length) {
      removeStakeholder(stakeholders[stakeholders.length - 1]);
    }
  }

  function discard() {
    reset(defaultValues);
    setDraft("");
    slugEdited.current = false;
  }

  async function onSubmit(values: ProjectValues) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    setCreated(values);
  }

  const summary = [
    engagements.find((item) => item.value === engagement)?.title,
    labelOf(budgets, budget) ?? "No budget yet",
    `${stakeholders.length} ${stakeholders.length === 1 ? "stakeholder" : "stakeholders"}`,
  ].join(" · ");

  if (created) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10">
        <Card className="shadow-none">
          <CardContent className="flex flex-col items-center gap-6 py-6 text-center">
            <div className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-full">
              <CheckIcon className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold">
                {created.projectName} is set up
              </h2>
              <p className="text-muted-foreground text-sm text-balance">
                The client portal is live and {created.stakeholders.length}{" "}
                {created.stakeholders.length === 1
                  ? "invite was"
                  : "invites were"}{" "}
                queued for the kickoff call.
              </p>
            </div>
            <dl className="bg-muted/50 grid w-full max-w-2xl gap-3 rounded-2xl border p-4 text-left text-sm sm:grid-cols-3">
              <div className="min-w-0">
                <dt className="text-muted-foreground">Portal</dt>
                <dd className="font-medium break-all">
                  loomline.studio/{created.slug}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Budget</dt>
                <dd className="font-medium">
                  {labelOf(budgets, created.budget)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Kickoff</dt>
                <dd className="font-medium">
                  {labelOf(kickoffs, created.kickoff)}
                </dd>
              </div>
            </dl>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button
                variant="outline"
                onClick={() => {
                  discard();
                  setCreated(null);
                }}
              >
                Set up another
              </Button>
              <Button>Open project</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <Card className="gap-0 py-0 shadow-none">
        <CardHeader className="border-b py-6">
          <CardTitle className="text-lg">New client project</CardTitle>
          <CardDescription>
            Set up a delivery space before the kickoff call.
          </CardDescription>
          <CardAction>
            <Badge variant={isDirty ? "default" : "secondary"}>
              {isDirty ? "Unsaved" : "Draft"}
            </Badge>
          </CardAction>
        </CardHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="contents">
          <CardContent className="py-6">
            <div className="divide-y divide-dashed">
              <Row
                id="cp-name"
                title="Project name"
                description="Shown to the client in every update."
                invalid={!!errors.projectName}
              >
                <InputGroup>
                  <InputGroupAddon>
                    <BriefcaseIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    id="cp-name"
                    placeholder="Harbor Coffee relaunch"
                    aria-invalid={!!errors.projectName}
                    {...nameField}
                  />
                </InputGroup>
                <FieldError errors={[errors.projectName]} />
              </Row>

              <Row
                id="cp-slug"
                title="Client portal"
                description="Private link where the client reviews work."
                invalid={!!errors.slug}
              >
                <InputGroup>
                  <InputGroupAddon>
                    <InputGroupText>loomline.studio/</InputGroupText>
                  </InputGroupAddon>
                  <InputGroupInput
                    id="cp-slug"
                    placeholder="harbor-coffee"
                    className="!pl-0.5"
                    aria-invalid={!!errors.slug}
                    {...slugField}
                  />
                </InputGroup>
                {errors.slug ? (
                  <FieldError errors={[errors.slug]} />
                ) : (
                  <p className="text-muted-foreground text-xs">
                    Filled in from the project name until you edit it.
                  </p>
                )}
              </Row>

              <Row
                title="Engagement"
                description="Decides the default milestones."
              >
                <Controller
                  control={control}
                  name="engagement"
                  render={({ field }) => (
                    <RadioGroup
                      value={field.value}
                      onValueChange={field.onChange}
                      className="gap-3"
                    >
                      {engagements.map((item) => (
                        <Field key={item.value} orientation="horizontal">
                          <RadioGroupItem
                            value={item.value}
                            id={`cp-eng-${item.value}`}
                          />
                          <FieldContent className="gap-0.5">
                            <FieldLabel htmlFor={`cp-eng-${item.value}`}>
                              {item.title}
                            </FieldLabel>
                            <FieldDescription>{item.detail}</FieldDescription>
                          </FieldContent>
                        </Field>
                      ))}
                    </RadioGroup>
                  )}
                />
              </Row>

              <Row
                id="cp-budget"
                title="Budget"
                description="Approved range for the full scope."
                invalid={!!errors.budget}
              >
                <Controller
                  control={control}
                  name="budget"
                  render={({ field, fieldState }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        field.onChange(value);
                        field.onBlur();
                      }}
                    >
                      <SelectTrigger
                        id="cp-budget"
                        className="w-full"
                        aria-invalid={fieldState.invalid}
                      >
                        <SelectValue placeholder="Select a range" />
                      </SelectTrigger>
                      <SelectContent>
                        {budgets.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <FieldError errors={[errors.budget]} />
              </Row>

              <Row
                id="cp-kickoff"
                title="Kickoff"
                description="When the first workshop happens."
              >
                <Controller
                  control={control}
                  name="kickoff"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="cp-kickoff" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {kickoffs.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Row>

              <Row
                id="cp-template"
                title="Board template"
                description="Columns and tasks created on day one."
              >
                <Controller
                  control={control}
                  name="template"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="cp-template" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {templates.map((item) => (
                          <SelectItem key={item.value} value={item.value}>
                            {item.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Row>

              <Row
                id="cp-people"
                title="Client stakeholders"
                description="Press Enter or comma to add a name."
                invalid={!!errors.stakeholders}
              >
                <InputGroup className="h-auto min-h-9 flex-wrap gap-1.5 py-1.5 pr-1.5 pl-1.5">
                  {stakeholders.map((name) => (
                    <Badge
                      key={name}
                      variant="secondary"
                      className="h-6 gap-1 pr-1 pl-2.5"
                    >
                      {name}
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => removeStakeholder(name)}
                        aria-label={`Remove ${name}`}
                        className="hover:bg-foreground/10 dark:hover:bg-foreground/10 size-4"
                      >
                        <XIcon className="size-3" />
                      </Button>
                    </Badge>
                  ))}
                  <InputGroupInput
                    id="cp-people"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    onKeyDown={onStakeholderKey}
                    placeholder={
                      stakeholders.length ? "Add another" : "Add a stakeholder"
                    }
                    aria-invalid={!!errors.stakeholders}
                    className="h-6 min-w-28 px-1.5"
                  />
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Add stakeholder"
                    disabled={!draft.trim()}
                    onClick={addStakeholder}
                  >
                    <PlusIcon />
                  </InputGroupButton>
                </InputGroup>
                <FieldError errors={[errors.stakeholders]} />
              </Row>

              <Row
                id="cp-digest"
                title="Weekly digest"
                description="Email progress to stakeholders on Fridays."
              >
                <Controller
                  control={control}
                  name="weeklyDigest"
                  render={({ field }) => (
                    <div className="flex items-center gap-3">
                      <Switch
                        id="cp-digest"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                      <span className="text-muted-foreground text-sm">
                        {field.value ? "On" : "Off"}
                      </span>
                    </div>
                  )}
                />
              </Row>

              <Row
                id="cp-brief"
                title="Brief"
                description="Context for designers joining later."
                invalid={!!errors.brief}
              >
                <Textarea
                  id="cp-brief"
                  rows={4}
                  placeholder="New menu boards and a mobile ordering flow ahead of the spring opening."
                  aria-invalid={!!errors.brief}
                  {...register("brief")}
                />
                <div className="flex items-start justify-between gap-3">
                  <FieldError errors={[errors.brief]} />
                  <span
                    className={cn(
                      "text-muted-foreground ml-auto text-xs tabular-nums",
                      brief.length > BRIEF_MAX && "text-destructive",
                    )}
                  >
                    {brief.length}/{BRIEF_MAX}
                  </span>
                </div>
              </Row>
            </div>
          </CardContent>

          <CardFooter className="bg-muted/50 flex-col items-stretch gap-3 border-t py-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-muted-foreground text-sm">{summary}</p>
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                disabled={
                  isSubmitting ||
                  (!isDirty && !draft && Object.keys(errors).length === 0)
                }
                onClick={discard}
              >
                Discard
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? <Spinner /> : <FolderPlusIcon />}
                {isSubmitting ? "Creating project" : "Create project"}
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
