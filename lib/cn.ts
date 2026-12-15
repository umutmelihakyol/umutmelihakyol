import clsx, { type ClassValue } from "clsx";

/** Koşullu CSS sınıflarını birleştirir. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
