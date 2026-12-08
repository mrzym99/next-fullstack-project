// src/lib/form-context.ts
"use client";

import { createFormHookContexts } from "@tanstack/react-form";

export const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts();

export type BaseFieldProps = {
  label: string;
  description?: string;
};
