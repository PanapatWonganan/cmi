"use client";

import * as React from "react";
import { Form, Field as FormischField, useForm } from "@formisch/react";
import type { SubmitHandler } from "@formisch/react";
import { FlagIcon } from "lucide-react";
import * as v from "valibot";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";

const reasons = [
  { value: "incomplete", label: "Question is unclear" },
  { value: "wrong-answer", label: "Answer is wrong" },
  { value: "other", label: "Something else" },
];

export default function ReportQuestionDialog() {
  const [open, setOpen] = React.useState(true);
  const [reason, setReason] = React.useState("other");

  const reasonRef = React.useRef(reason);
  reasonRef.current = reason;

  const FormSchema = React.useMemo(
    () =>
      v.object({
        explanation: v.pipe(
          v.string(),
          v.check(
            (input) =>
              reasonRef.current !== "other" || input.trim().length > 0,
            "Please tell us a bit more.",
          ),
        ),
      }),
    [],
  );

  const form = useForm({
    schema: FormSchema,
    initialInput: {
      explanation:
        "This entry repeats a previous prompt and overlaps with several almost identical items.",
    },
    validate: "submit",
    revalidate: "input",
  });

  const handleSubmit: SubmitHandler<typeof FormSchema> = () => {
    setOpen(false);
  };

  return (
    <div className="flex h-screen w-full items-center justify-center px-4">
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-8">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button variant="outline" />}>Flag question</DialogTrigger>
          <DialogContent className="sm:max-w-md" showCloseButton={false}>
            <Form of={form} onSubmit={handleSubmit} className="contents">
              <div className="flex flex-col items-center gap-2 pt-2">
                <span className="bg-muted flex size-12 items-center justify-center rounded-full">
                  <FlagIcon className="text-primary size-5" />
                </span>
                <DialogHeader className="items-center pt-2">
                  <DialogTitle className="text-lg">
                    Flag this question
                  </DialogTitle>
                </DialogHeader>
              </div>

              <DialogDescription>
                What best explains why you want to flag this question for us?
              </DialogDescription>

              <RadioGroup value={reason} onValueChange={setReason}>
                {reasons.map((item) => (
                  <div key={item.value} className="flex items-center gap-3">
                    <RadioGroupItem value={item.value} id={item.value} />
                    <Label htmlFor={item.value}>{item.label}</Label>
                  </div>
                ))}
              </RadioGroup>

              {reason === "other" && (
                <FormischField of={form} path={["explanation"]}>
                  {(field) => (
                    <Field
                      className="flex flex-col gap-2"
                      data-invalid={field.errors !== null}
                    >
                      <Label
                        htmlFor="report-reason"
                        className="text-muted-foreground font-normal"
                      >
                        Tell us a bit more
                      </Label>
                      <Textarea
                        {...field.props}
                        id="report-reason"
                        value={field.input ?? ""}
                        className="min-h-28"
                        aria-invalid={field.errors !== null}
                      />
                      {field.errors && (
                        <FieldError
                          errors={field.errors.map((message) => ({ message }))}
                        />
                      )}
                    </Field>
                  )}
                </FormischField>
              )}

              <DialogFooter className="gap-3 sm:justify-center">
                <Button
                  type="button"
                  variant="secondary"
                  className="rounded-full px-8"
                  onClick={() => setOpen(false)}
                >
                  Dismiss
                </Button>
                <Button type="submit" className="grow rounded-full px-8">
                  Submit
                </Button>
              </DialogFooter>
            </Form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
