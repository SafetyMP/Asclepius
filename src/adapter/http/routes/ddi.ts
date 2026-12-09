import type { Hono } from 'hono';
import type { MedicationRequest } from '@/domain/fhir';
import { ForbiddenError } from '@/errors';
import { canAccessPatient } from '@/service/auth/policy';
import type { AppVariables, HttpDeps } from '../app';

/**
 * DDI HTTP endpoint — `POST /MedicationRequest/$check-interactions`.
 *
 * Fetches the patient's active MedicationRequests via search, evaluates them
 * against the DDI knowledge base, and returns the detected interactions.
 */
export function registerDdiRoutes(app: Hono<{ Variables: AppVariables }>, deps: HttpDeps): void {
  app.post('/MedicationRequest/$check-interactions', async (c) => {
    if (!deps.ddi) {
      return c.json({ error: 'DDI service not configured' }, 404);
    }
    const body = (await c.req.json().catch(() => null)) as {
      patientId?: unknown;
    } | null;
    if (typeof body?.patientId !== 'string') {
      return c.json({ error: 'Missing or invalid patientId' }, 400);
    }
    const ctx = c.get('authCtx');
    if (deps.auth && !ctx) return c.json({ error: 'Unauthorized' }, 401);
    if (ctx && !canAccessPatient(ctx, body.patientId)) {
      throw new ForbiddenError('Patient compartment violation');
    }
    const query = new URLSearchParams({ patient: body.patientId }).toString();
    const result = deps.search('MedicationRequest', query, deps.repo);
    const meds = result.resources as unknown as readonly MedicationRequest[];
    const alerts = deps.ddi.check(meds);
    return c.json({ interactions: alerts });
  });
}
