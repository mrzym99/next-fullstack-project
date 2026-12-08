// src/lib/form.ts
"use client";

import { createFormHook } from "@tanstack/react-form";

import { CheckboxField, TextField, TextareaField } from "@/components/forms/fields";
import { SubmitButton } from "@/components/forms/submit-button";
import { fieldContext, formContext } from "@/lib/form-context";

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, TextareaField, CheckboxField },
  formComponents: { SubmitButton },
});
