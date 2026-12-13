import type { ResourceType } from '@/domain/fhir';
import type { ResourceRepository, StoredResource } from '@/port/repository';

/**
 * Search port.
 *
 * The HTTP adapter depends on this port (not on `@/service/search` directly),
 * keeping the ports-and-adapters invariant honest: an adapter depends on
 * `@/port` + `@/domain` only. The composition root (`src/app.ts`) injects the
 * concrete `search` function from `@/service/search`, which satisfies
 * `SearchFn` structurally.
 */

/** Result of executing a FHIR search against a repository. */
export interface SearchResult {
  /** Matches after sort + pagination. */
  readonly resources: readonly StoredResource[];
  /** Total matches BEFORE pagination (for `Bundle.total`). */
  readonly total: number;
  /** Applied operators for building links without reinterpreting the query. */
  readonly pagination?: { readonly count: number; readonly page: number };
}

/** Read operations available to a search, including chained-reference lookups. */
export type SearchRepository = Pick<ResourceRepository, 'read' | 'list'>;

/** Execute a FHIR search query string against its visible records. */
export type SearchFn = (
  resourceType: ResourceType,
  query: string,
  repo: SearchRepository,
) => SearchResult;
