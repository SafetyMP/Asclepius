import { id as fhirId, type ResourceType } from '@/domain/fhir';
import type { AuthContext, ParsedScope } from '@/port/auth';
import { patientAccess } from './patient-access.generated';

/**
 * Authorization policy — pure functions over the `AuthContext` port type and
 * `ResourceType` (domain). The HTTP middleware receives `can()` through
 * `AuthDeps`. Patient-specific operations also call `canAccessPatient()`.
 *
 * Roles are informational. Scopes cover resource/action pairs. A patient-scoped
 * principal with a patient ID is also bound on explicitly targeted patient
 * operations and each candidate in Patient collection searches.
 */

export type FhirAction = 'read' | 'write';

/** A single scope grants the (resourceType, action) pair via wildcard matching. */
export function scopeMatches(
  scope: ParsedScope,
  resourceType: ResourceType,
  action: FhirAction,
): boolean {
  const resourceOk = scope.resource === '*' || scope.resource === resourceType;
  const actionOk = scope.action === '*' || scope.action === action;
  return resourceOk && actionOk;
}

/** Does ANY of the principal's scopes grant the requested (resourceType, action)? */
export function can(
  ctx: AuthContext,
  resourceType: ResourceType,
  action: FhirAction,
  resourceId?: string,
): boolean {
  const scopeOk = ctx.scopes.some((s) => scopeMatches(s, resourceType, action));
  if (!scopeOk) return false;
  if (resourceType === 'Patient' && resourceId !== undefined) {
    return canAccessPatient(ctx, resourceId);
  }
  return true;
}

/** Apply the Lean decision table to the verified scope and patient identity. */
export function canAccessPatient(ctx: AuthContext, patientId: string): boolean {
  const scope = ctx.scopes.some((s) => s.context === 'patient') ? 'patientScope' : 'otherScopes';
  const rules = patientAccess[scope];
  if (ctx.patientId === undefined) return rules.absent;
  if (!fhirId.safeParse(ctx.patientId).success) return rules.invalid;
  return ctx.patientId === patientId ? rules.same : rules.different;
}
