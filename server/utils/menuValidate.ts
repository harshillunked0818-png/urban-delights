import { badRequest, optionalString, requireString } from "./validate";

/**
 * Validation for Menu Manager payloads (owner-only writes).
 *
 * `validateMenuPayload(body, { partial })` returns a normalized object with
 * only the fields that were present (or all required fields when not
 * partial). PATCH handlers merge this over the existing row, so a status
 * toggle never has to resend the whole dish.
 */

export const MENU_CATEGORIES = [
  "specials",
  "starters",
  "mains",
  "tiffin",
  "breads",
  "desserts",
  "beverages",
] as const;

export const MENU_STATUSES = ["available", "hidden"] as const;

const MAX_IMAGE_URL_LENGTH = 2_000_000;
const IMAGE_DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=\s]+$/;

function validateImageUrl(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") badRequest("Dish image must be a URL or an uploaded image");
  const s = value.trim();
  if (!s) return "";
  if (s.length > MAX_IMAGE_URL_LENGTH) {
    badRequest("Dish image is too large (max ~1.5 MB). Please use a smaller image.");
  }
  if (IMAGE_DATA_URL_RE.test(s)) return s;
  try {
    const u = new URL(s);
    if (u.protocol === "https:") return s;
  } catch {
    /* fall through to rejection */
  }
  badRequest("Dish image must be an uploaded PNG/JPEG/WebP image (max ~1.5 MB) or an https image URL.");
}

function optionalBool(value: unknown, field: string): boolean | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "boolean") badRequest(`${field} must be true or false`);
  return value;
}

function optionalInt(
  value: unknown,
  field: string,
  min: number,
  max: number,
): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    badRequest(`${field} must be a whole number between ${min} and ${max}`);
  }
  return n;
}

function validateTags(value: unknown): string[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) badRequest("Tags must be a list");
  const tags = value
    .filter((t): t is string => typeof t === "string")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 10);
  for (const t of tags) {
    if (t.length > 40) badRequest("Each tag must be 40 characters or fewer");
  }
  return tags;
}

function validateOptions(value: unknown): any[] | undefined {
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value)) badRequest("Options must be a list");
  if (value.length > 5) badRequest("A dish can have at most 5 option groups");
  const out: any[] = [];
  for (const group of value) {
    const name = typeof group?.name === "string" ? group.name.trim() : "";
    if (!name || name.length > 60) badRequest("Each option group needs a name (max 60 characters)");
    if (!Array.isArray(group?.choices) || group.choices.length === 0 || group.choices.length > 10) {
      badRequest(`Option group "${name}" needs between 1 and 10 choices`);
    }
    const choices = group.choices.map((c: any) => {
      const label = typeof c?.label === "string" ? c.label.trim() : "";
      if (!label || label.length > 80) badRequest(`Option group "${name}" has an invalid choice label`);
      const extraPrice = Number(c?.extraPrice ?? 0);
      if (!Number.isFinite(extraPrice) || extraPrice < 0 || extraPrice > 100000) {
        badRequest(`Choice "${label}" has an invalid extra price`);
      }
      return { label, extraPrice };
    });
    out.push({ name, choices });
  }
  return out;
}

export interface MenuPayload {
  name?: string;
  hindiName?: string | null;
  category?: string;
  price?: number;
  description?: string;
  image?: string;
  isVeg?: boolean;
  isJainAvailable?: boolean;
  spiceLevel?: number;
  isChefSpecial?: boolean;
  isBestSeller?: boolean;
  prepTimeMinutes?: number;
  calories?: number | null;
  tags?: string[];
  options?: any[] | null;
  status?: string;
  sortOrder?: number;
}

export function validateMenuPayload(body: any, opts: { partial: boolean }): MenuPayload {
  if (!body || typeof body !== "object") badRequest("Invalid menu item payload");
  const out: MenuPayload = {};
  const has = (k: string) => body[k] !== undefined;

  if (!opts.partial || has("name")) out.name = requireString(body.name, "Dish name", 120);
  if (!opts.partial || has("hindiName")) out.hindiName = optionalString(body.hindiName, "Hindi name", 120);
  if (!opts.partial || has("category")) {
    const cat = typeof body.category === "string" ? body.category.trim() : "";
    if (!(MENU_CATEGORIES as readonly string[]).includes(cat)) {
      badRequest(`Invalid category. Must be one of: ${MENU_CATEGORIES.join(", ")}`);
    }
    out.category = cat;
  }
  if (!opts.partial || has("price")) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price <= 0 || price > 100000) {
      badRequest("Price must be a number greater than 0");
    }
    out.price = price;
  }
  if (!opts.partial || has("description")) {
    out.description = optionalString(body.description, "Description", 1000) ?? "";
  }
  if (!opts.partial || has("image")) out.image = validateImageUrl(body.image);
  if (!opts.partial || has("isVeg")) out.isVeg = optionalBool(body.isVeg, "Pure veg") ?? true;
  if (!opts.partial || has("isJainAvailable")) out.isJainAvailable = optionalBool(body.isJainAvailable, "Jain available") ?? false;
  if (!opts.partial || has("spiceLevel")) out.spiceLevel = optionalInt(body.spiceLevel, "Spice level", 1, 3) ?? 1;
  if (!opts.partial || has("isChefSpecial")) out.isChefSpecial = optionalBool(body.isChefSpecial, "Chef special") ?? false;
  if (!opts.partial || has("isBestSeller")) out.isBestSeller = optionalBool(body.isBestSeller, "Best seller") ?? false;
  if (!opts.partial || has("prepTimeMinutes")) out.prepTimeMinutes = optionalInt(body.prepTimeMinutes, "Prep time", 1, 240) ?? 10;
  if (!opts.partial || has("calories")) {
    out.calories = body.calories === null || body.calories === "" ? null : optionalInt(body.calories, "Calories", 0, 10000) ?? null;
  }
  if (!opts.partial || has("tags")) out.tags = validateTags(body.tags) ?? [];
  if (!opts.partial || has("options")) out.options = validateOptions(body.options) ?? null;
  if (!opts.partial || has("status")) {
    const status = typeof body.status === "string" ? body.status.trim() : "";
    if (!(MENU_STATUSES as readonly string[]).includes(status)) {
      badRequest(`Invalid status. Must be one of: ${MENU_STATUSES.join(", ")}`);
    }
    out.status = status;
  }
  if (!opts.partial || has("sortOrder")) out.sortOrder = optionalInt(body.sortOrder, "Sort order", 0, 100000) ?? 0;

  return out;
}
