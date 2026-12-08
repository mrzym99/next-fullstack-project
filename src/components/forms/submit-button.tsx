// src/components/forms/submit-button.tsx
"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { useFormContext } from "@/lib/form-context";

export function SubmitButton({
  children,
  pendingLabel = "保存中…",
  disabled,
  ...props
}: React.ComponentProps<typeof Button> & { pendingLabel?: string }) {
  const form = useFormContext();

  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" {...props} disabled={disabled || isSubmitting}>
          {isSubmitting ? pendingLabel : children}
        </Button>
      )}
    </form.Subscribe>
  );
}
