// src/server/errors.ts
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const Errors = {
  unauthorized: (message = "请先登录") => new ApiError(401, message),
  forbidden: (message = "没有权限") => new ApiError(403, message),
  notFound: (message = "找不到资源") => new ApiError(404, message),
  conflict: (message = "数据冲突") => new ApiError(409, message),
  tooMany: (message = "操作太频繁，请稍后再试") => new ApiError(429, message),
};

// 给 Server Action 用：ApiError 的 message 可以给用户看，其它一律兜底
export function toActionMessage(error: unknown, fallback = "操作失败，请稍后再试") {
  return error instanceof ApiError ? error.message : fallback;
}
