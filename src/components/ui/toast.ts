export type ToastVariant = "success" | "error" | "info";

export type ToastData = {
  id: number;
  variant: ToastVariant;
  message: string;
};

// Kept outside React, so every island on the page shares the same toasts.
let toasts: readonly ToastData[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function set(next: readonly ToastData[]) {
  toasts = next;
  listeners.forEach((listener) => listener());
}

function show(variant: ToastVariant, message: string) {
  set([...toasts, { id: nextId++, variant, message }]);
}

/** Shows a message in the corner of the page. The page needs a `<Toaster>`. */
export const toast = {
  success: (message: string) => show("success", message),
  info: (message: string) => show("info", message),
  /** Stays until it's closed; the others disappear after 5 seconds. */
  error: (message: string) => show("error", message),
};

export function dismissToast(id: number) {
  set(toasts.filter((t) => t.id !== id));
}

export function subscribeToToasts(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getToasts = () => toasts;
