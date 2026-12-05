"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  CalendarIcon,
  CheckIcon,
  ClipboardCheckIcon,
  CopyIcon,
  FileTextIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

const ORDER_NUMBER = "WO-24817";

const orderTypes = [
  { value: "standard", label: "Standard order" },
  { value: "rush", label: "Rush, ships in 24h" },
  { value: "sample", label: "Sample pack" },
  { value: "consignment", label: "Consignment" },
];

const customers = [
  {
    value: "harbor",
    label: "Harbor & Pine Cafe",
    terms: "Net 30",
    currency: "USD",
  },
  {
    value: "kettle",
    label: "Kettle Street Grocers",
    terms: "Net 15",
    currency: "CAD",
  },
  {
    value: "moss",
    label: "Moss Lane Bakehouse",
    terms: "Due on receipt",
    currency: "GBP",
  },
  {
    value: "alder",
    label: "Alder Hotel Group",
    terms: "Net 45",
    currency: "EUR",
  },
];

const currencies = {
  USD: { symbol: "$", rate: 1 },
  EUR: { symbol: "€", rate: 1.0842 },
  GBP: { symbol: "£", rate: 1.2715 },
  CAD: { symbol: "CA$", rate: 0.731 },
} as const;

type CurrencyCode = keyof typeof currencies;

const warehouses = [
  { value: "pdx", label: "PDX-01, Portland roastery" },
  { value: "sea", label: "SEA-02, Seattle depot" },
  { value: "oak", label: "OAK-03, Oakland cross-dock" },
];

const projects = [
  { value: "none", label: "No project" },
  { value: "holiday", label: "Holiday blend launch" },
  { value: "retail", label: "Retail shelf expansion" },
];

const orderSchema = z.object({
  orderType: z.string().min(1, "Choose an order type."),
  orderDate: z.date({ message: "Pick an order date." }),
  customer: z.string().min(1, "Select a customer."),
  customerRef: z
    .string()
    .trim()
    .min(1, "Customer PO number is required.")
    .regex(/^[A-Za-z0-9-]{3,20}$/, "Use 3 to 20 letters, digits or dashes."),
  externalRef: z.string().trim().max(24, "Keep it under 24 characters."),
  currency: z.enum(["USD", "EUR", "GBP", "CAD"]),
  amount: z
    .string()
    .min(1, "Enter the order amount.")
    .refine((value) => Number(value) > 0, "Amount must be greater than zero.")
    .refine(
      (value) => Number(value) <= 250000,
      "Orders above 250,000 need approval.",
    ),
  warehouse: z.string().min(1, "Choose where it ships from."),
  project: z.string(),
  note: z.string().max(240, "Keep the note under 240 characters."),
});

type OrderValues = z.infer<typeof orderSchema>;

const defaultValues: Partial<OrderValues> = {
  orderType: "",
  orderDate: undefined,
  customer: "",
  customerRef: "",
  externalRef: "",
  currency: "USD",
  amount: "",
  warehouse: "",
  project: "none",
  note: "",
};

// Picked dates are local calendar days, so they are formatted in the viewer's time zone.
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function formatMoney(value: number, currency: CurrencyCode) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(
    value,
  );
}

export default function WholesaleOrderForm() {
  const [copied, setCopied] = useState(false);
  const [dateOpen, setDateOpen] = useState(false);
  const [created, setCreated] = useState<OrderValues | null>(null);

  const {
    control,
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<OrderValues>({
    resolver: zodResolver(orderSchema),
    defaultValues,
    mode: "onTouched",
  });

  const currency = watch("currency");
  const amount = Number(watch("amount")) || 0;
  const customerValue = watch("customer");
  const note = watch("note");
  const customer = customers.find((item) => item.value === customerValue);
  const rate = currencies[currency].rate;
  const baseAmount = amount * rate;

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(ORDER_NUMBER);
    } catch {
      // Clipboard can be blocked in iframes; the visual confirmation still helps.
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function onSubmit(values: OrderValues) {
    await new Promise((resolve) => setTimeout(resolve, 900));
    setCreated(values);
  }

  function startOver() {
    reset(defaultValues);
    setCreated(null);
  }

  if (created) {
    const createdCustomer = customers.find(
      (item) => item.value === created.customer,
    );
    const total = Number(created.amount);

    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10">
        <Card className="shadow-none">
          <CardContent className="flex flex-col items-center gap-6 py-6 text-center">
            <div className="bg-primary text-primary-foreground flex size-12 items-center justify-center rounded-full">
              <CheckIcon className="size-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-semibold">
                Invoice drafted for {ORDER_NUMBER}
              </h2>
              <p className="text-muted-foreground text-sm text-balance">
                {createdCustomer?.label} will receive it once you approve it in
                Billing.
              </p>
            </div>
            <dl className="bg-muted/50 grid w-full max-w-2xl gap-3 rounded-2xl border p-4 text-left text-sm sm:grid-cols-4">
              <div>
                <dt className="text-muted-foreground">Order date</dt>
                <dd className="font-medium">
                  {dateFormat.format(created.orderDate)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Customer PO</dt>
                <dd className="font-medium break-all">{created.customerRef}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Amount</dt>
                <dd className="font-medium tabular-nums">
                  {formatMoney(total, created.currency)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Terms</dt>
                <dd className="font-medium">{createdCustomer?.terms}</dd>
              </div>
            </dl>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button variant="outline" onClick={startOver}>
                New order
              </Button>
              <Button>
                <FileTextIcon />
                Open invoice
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10">
      <Card className="shadow-none">
        <CardHeader className="border-b">
          <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
            New wholesale order
            <Badge variant="secondary">Draft</Badge>
          </CardTitle>
          <CardDescription>
            Bean and equipment orders for cafe and retail partners. Fields
            marked optional can wait.
          </CardDescription>
        </CardHeader>

        <form noValidate onSubmit={handleSubmit(onSubmit)} className="contents">
          <CardContent>
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Order details</FieldLegend>
                <FieldDescription>
                  Who is buying and how this order is classified.
                </FieldDescription>
                <FieldGroup className="grid gap-5 sm:grid-cols-2">
                  <Controller
                    control={control}
                    name="orderType"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="wo-type">Order type</FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger
                            id="wo-type"
                            className="w-full"
                            aria-invalid={fieldState.invalid}
                            onBlur={field.onBlur}
                          >
                            <SelectValue placeholder="Select a type" />
                          </SelectTrigger>
                          <SelectContent>
                            {orderTypes.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />

                  <Field>
                    <FieldLabel htmlFor="wo-number">Order number</FieldLabel>
                    <InputGroup>
                      <InputGroupInput
                        id="wo-number"
                        value={ORDER_NUMBER}
                        readOnly
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-xs"
                          aria-label={copied ? "Copied" : "Copy order number"}
                          onClick={copyNumber}
                        >
                          {copied ? <CheckIcon /> : <CopyIcon />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldDescription>
                      Assigned automatically when the draft opened.
                    </FieldDescription>
                  </Field>

                  <Controller
                    control={control}
                    name="orderDate"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="wo-date">Order date</FieldLabel>
                        <Popover
                          open={dateOpen}
                          onOpenChange={(open) => {
                            setDateOpen(open);
                            if (!open) field.onBlur();
                          }}
                        >
                          <PopoverTrigger render={<Button id="wo-date" type="button" variant="outline" aria-invalid={fieldState.invalid} className={cn(
                                                                "bg-input/50 w-full justify-between border-transparent font-normal",
                                                                !field.value && "text-muted-foreground",
                                                              )} />}>{field.value
                                                                ? dateFormat.format(field.value)
                                                                : "Pick a date"}<CalendarIcon className="text-muted-foreground" /></PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              defaultMonth={field.value ?? new Date(2026, 9, 1)}
                              onSelect={(date) => {
                                field.onChange(date);
                                setDateOpen(false);
                              }}
                            />
                          </PopoverContent>
                        </Popover>
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />

                  <Field data-invalid={!!errors.customerRef}>
                    <FieldLabel htmlFor="wo-ref">Customer PO number</FieldLabel>
                    <InputGroup>
                      <InputGroupAddon>
                        <InputGroupText>#</InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        id="wo-ref"
                        placeholder="HP-1188"
                        aria-invalid={!!errors.customerRef}
                        {...register("customerRef")}
                      />
                    </InputGroup>
                    <FieldError errors={[errors.customerRef]} />
                  </Field>

                  <Controller
                    control={control}
                    name="customer"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="wo-customer">Customer</FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={(value) => {
                            field.onChange(value);
                            const match = customers.find(
                              (item) => item.value === value,
                            );
                            if (match)
                              setValue(
                                "currency",
                                match.currency as CurrencyCode,
                              );
                          }}
                        >
                          <SelectTrigger
                            id="wo-customer"
                            className="w-full"
                            aria-invalid={fieldState.invalid}
                            onBlur={field.onBlur}
                          >
                            <SelectValue placeholder="Select a customer" />
                          </SelectTrigger>
                          <SelectContent>
                            {customers.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {fieldState.error ? (
                          <FieldError errors={[fieldState.error]} />
                        ) : (
                          <FieldDescription>
                            {customer
                              ? `Terms: ${customer.terms}. Billed in ${customer.currency} by default.`
                              : "Payment terms and currency load from the account."}
                          </FieldDescription>
                        )}
                      </Field>
                    )}
                  />

                  <Field data-invalid={!!errors.externalRef}>
                    <FieldLabel htmlFor="wo-external">
                      Marketplace reference{" "}
                      <span className="text-muted-foreground font-normal">
                        (optional)
                      </span>
                    </FieldLabel>
                    <Input
                      id="wo-external"
                      placeholder="SHOP-551203"
                      aria-invalid={!!errors.externalRef}
                      {...register("externalRef")}
                    />
                    <FieldError errors={[errors.externalRef]} />
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSeparator />

              <FieldSet>
                <FieldLegend>Amount and currency</FieldLegend>
                <FieldDescription>
                  Enter the amount in the customer currency. Reports use the USD
                  base.
                </FieldDescription>
                <FieldGroup className="grid gap-5 sm:grid-cols-[160px_1fr_1fr]">
                  <Controller
                    control={control}
                    name="currency"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="wo-currency">Currency</FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger id="wo-currency" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {(Object.keys(currencies) as CurrencyCode[]).map(
                              (code) => (
                                <SelectItem key={code} value={code}>
                                  {code}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      </Field>
                    )}
                  />

                  <Field data-invalid={!!errors.amount}>
                    <FieldLabel htmlFor="wo-amount">Order amount</FieldLabel>
                    <InputGroup>
                      <InputGroupAddon>
                        <InputGroupText>
                          {currencies[currency].symbol}
                        </InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        id="wo-amount"
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min={0}
                        placeholder="0.00"
                        aria-invalid={!!errors.amount}
                        className="tabular-nums"
                        {...register("amount")}
                      />
                    </InputGroup>
                    <FieldError errors={[errors.amount]} />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="wo-base">Base amount (USD)</FieldLabel>
                    <InputGroup data-disabled>
                      <InputGroupInput
                        id="wo-base"
                        readOnly
                        tabIndex={-1}
                        value={formatMoney(baseAmount, "USD")}
                        className="tabular-nums"
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupText className="tabular-nums">
                          x {rate.toFixed(4)}
                        </InputGroupText>
                      </InputGroupAddon>
                    </InputGroup>
                    <FieldDescription>
                      Rate locked at Oct 4, 2026 close.
                    </FieldDescription>
                  </Field>
                </FieldGroup>
              </FieldSet>

              <FieldSeparator />

              <FieldSet>
                <FieldLegend>Fulfillment</FieldLegend>
                <FieldDescription>
                  Where the goods ship from and how the order is tracked.
                </FieldDescription>
                <FieldGroup className="grid gap-5 sm:grid-cols-2">
                  <Controller
                    control={control}
                    name="warehouse"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel htmlFor="wo-warehouse">
                          Ship from
                        </FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger
                            id="wo-warehouse"
                            className="w-full"
                            aria-invalid={fieldState.invalid}
                            onBlur={field.onBlur}
                          >
                            <SelectValue placeholder="Select a warehouse" />
                          </SelectTrigger>
                          <SelectContent>
                            {warehouses.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FieldError errors={[fieldState.error]} />
                      </Field>
                    )}
                  />

                  <Controller
                    control={control}
                    name="project"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel htmlFor="wo-project">Project</FieldLabel>
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger id="wo-project" className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {projects.map((item) => (
                              <SelectItem key={item.value} value={item.value}>
                                {item.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </Field>
                    )}
                  />

                  <Field data-invalid={!!errors.note} className="sm:col-span-2">
                    <div className="flex items-center justify-between gap-2">
                      <FieldLabel htmlFor="wo-note">Internal note</FieldLabel>
                      <span
                        className={cn(
                          "text-muted-foreground text-xs tabular-nums",
                          note.length > 240 && "text-destructive",
                        )}
                      >
                        {note.length}/240
                      </span>
                    </div>
                    <Textarea
                      id="wo-note"
                      rows={3}
                      placeholder="Paid by card at checkout. Pack the decaf separately and add two sample tins."
                      aria-invalid={!!errors.note}
                      {...register("note")}
                    />
                    {errors.note ? (
                      <FieldError errors={[errors.note]} />
                    ) : (
                      <FieldDescription>
                        Visible to your team only, never printed on the invoice.
                      </FieldDescription>
                    )}
                  </Field>
                </FieldGroup>
              </FieldSet>
            </FieldGroup>
          </CardContent>

          <CardFooter className="flex-col-reverse gap-2 border-t sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              className="w-full sm:w-auto"
              disabled={isSubmitting}
              onClick={startOver}
            >
              Discard draft
            </Button>
            <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row sm:items-center">
              {amount > 0 && (
                <span className="text-muted-foreground text-center text-sm sm:mr-2">
                  Total{" "}
                  <span className="text-foreground font-medium tabular-nums">
                    {formatMoney(amount, currency)}
                  </span>
                </span>
              )}
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={isSubmitting}
              >
                {isSubmitting ? <Spinner /> : <ClipboardCheckIcon />}
                {isSubmitting ? "Preparing invoice" : "Prepare invoice"}
              </Button>
            </div>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
