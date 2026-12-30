import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export class ApiError extends Error {
  constructor(
    message: string,
    public errors: Record<string, string> = {},
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new ApiError(error.message ?? "Something went wrong. Try again.", error.errors);
  }
  return response.status === 204 ? (undefined as T) : response.json();
}

export function useApi<T>(path: string, enabled = true) {
  // Delete confirmations always count afresh.
  const gcTime = path.endsWith("/delete-impact") ? 0 : undefined;
  return useQuery({ queryKey: [path], queryFn: () => api<T>(path), enabled, gcTime });
}

/** A change to the data. Everything is read again afterwards, so no screen goes stale. */
export function useSave<V, R = unknown>(save: (value: V) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: save,
    // A delete confirmation that is still open must not ask about the record that has just gone.
    onSuccess: () =>
      client.invalidateQueries({
        predicate: (q) => !String(q.queryKey[0]).endsWith("/delete-impact"),
      }),
  });
}
