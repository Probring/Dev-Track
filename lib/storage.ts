import { valid } from "./model";

export function readSetting(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSetting(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function readNames(key: string): string[] {
  try {
    const value: unknown = JSON.parse(readSetting(key) || "[]");
    if (!Array.isArray(value)) return [];
    return [
      ...new Set(
        value
          .filter((v): v is string => typeof v === "string" && valid(v))
          .map((v) => v.toLowerCase()),
      ),
    ];
  } catch {
    return [];
  }
}
