import { z } from 'zod';
import { airacDate } from './airac.js';

/** Where a document belongs in the register. */
export const documentPartSchema = z.enum([
  'GEN',
  'ENR',
  'AD',
  'AMDT',
  'SUP',
  'AIC',
  'NOTAM',
  'REGULATION',
  'ICAO',
]);

/**
 * What the platform may do with a document. UNKNOWN: name it only. LINK: point to the publisher.
 * REDISTRIBUTE: serve a copy, which needs the reference of a written permission.
 */
export const documentPermissionSchema = z.enum(['UNKNOWN', 'LINK', 'REDISTRIBUTE']);

/**
 * UNVERIFIED: nobody opened the text. VERIFIED: opened on the date shown. RECHECK: an AIRAC date
 * has passed since, so it may have changed. OUTDATED: withdrawn or replaced.
 */
export const documentStatusSchema = z.enum(['UNVERIFIED', 'VERIFIED', 'RECHECK', 'OUTDATED']);
export type DocumentStatus = z.infer<typeof documentStatusSchema>;

export const referenceDocumentSchema = z.object({
  key: z.string(),
  title: z.string(),
  source: z.string(),
  scope: z.enum(['ICAO', 'NATIONAL', 'OTHER']),
  part: documentPartSchema,
  publishedOn: z.iso.date().nullable(),
  revision: z.string().nullable(),
  /** AIRAC effective date of the revision that was read. */
  effectiveOn: z.iso.date().nullable(),
  verifiedOn: z.iso.date().nullable(),
  url: z.string().nullable(),
  permission: documentPermissionSchema,
  status: documentStatusSchema,
});
export type ReferenceDocument = z.infer<typeof referenceDocumentSchema>;

export const documentsResponseSchema = z.object({ documents: z.array(referenceDocumentSchema) });
export type DocumentsResponse = z.infer<typeof documentsResponseSchema>;

/** Computed for a given day: a document grows old without anyone editing the register. */
export function documentStatus(
  document: { verifiedOn: string | null; followsAirac: boolean; withdrawnOn: string | null },
  today: string,
): DocumentStatus {
  if (document.withdrawnOn && document.withdrawnOn <= today) return 'OUTDATED';
  if (!document.verifiedOn) return 'UNVERIFIED';
  return document.followsAirac && airacDate(today) > document.verifiedOn ? 'RECHECK' : 'VERIFIED';
}
