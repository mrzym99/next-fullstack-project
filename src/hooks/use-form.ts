// src/hooks/use-form.ts
"use client";

import { useActionState } from "react";

/**
 * 所有表单 state 的最小要求：顶层错误 + 字段级错误。
 * PostState / CommentState / …都满足这个形状。
 */
type FormStateBase = { error?: string; fieldErrors?: Record<string, string> };

export function useForm<State extends FormStateBase>(
  action: (prev: State, formData: FormData) => Promise<State>,
  initialState: State,
) {
  // React 的类型签名要 Awaited<State>（允许 state 本身是 Promise）；
  // 我们的 state 都是普通对象，Awaited<State> 就是 State，这个断言不改变任何运行时行为
  const [state, formAction, pending] = useActionState(action, initialState as Awaited<State>);

  function fieldError(name: string) {
    return state.fieldErrors?.[name];
  }

  return { state, formAction, pending, fieldError };
}
