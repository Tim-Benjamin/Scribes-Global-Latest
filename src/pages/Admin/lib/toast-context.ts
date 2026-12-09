import { createContext } from "react";

export type Toast = { id: number; tone: "good" | "bad" | "neutral"; message: string };

export const ToastContext = createContext<{
  show: (message: string, tone?: Toast["tone"]) => void;
} | null>(null);
