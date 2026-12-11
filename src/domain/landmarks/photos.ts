import { z } from "zod";

const REUSABLE_LICENCE = /^(?:CC0(?: 1\.0)?|Public domain|CC BY(?:-SA)? \d\.\d(?: [a-z]{2})?)$/i;

export function isReusableLicence(name: string): boolean {
  return REUSABLE_LICENCE.test(name.trim());
}

export const photoCreditSchema = z.object({
  file: z.string().min(1),
  image: z.string().regex(/^[a-z-]+-\d+\.webp$/),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  author: z.string().min(1),
  licence: z.string().refine(isReusableLicence),
  licenceUrl: z.url().nullable(),
  page: z.url(),
});

export type PhotoCredit = z.infer<typeof photoCreditSchema>;

export const photoCreditsSchema = z.record(z.string(), z.array(photoCreditSchema));

export type Photo = PhotoCredit & { readonly src: string };

export function photoImageName(landmark: string, index: number): string {
  return `${landmark}-${String(index + 1)}.webp`;
}
