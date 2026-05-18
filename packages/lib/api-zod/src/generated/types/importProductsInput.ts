/**
 * Code generated for API types
 * Do not edit manually.
 * Api
 * API specification
 * OpenAPI spec version: 0.1.0
 */

export interface ImportProductsInput {
  /** Raw CSV text (Shopify format or Storezen format) */
  csv: string;
  /** Optionally assign all imported products to this collection */
  collectionId?: number | null;
  replaceExisting?: boolean;
}
