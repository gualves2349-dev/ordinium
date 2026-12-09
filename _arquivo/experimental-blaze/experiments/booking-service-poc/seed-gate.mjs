import { BookingError } from './memory-repository.mjs';

export function createFakeSeedGate({ environment, projectId, enabled, allowedProjects }) {
  const endpointIncluded = enabled === true && ['dev', 'hom'].includes(environment) && allowedProjects?.[environment] === projectId;
  return Object.freeze({
    endpointIncluded,
    authorize(principal, tenant) {
      if (!endpointIncluded) throw new BookingError('not-found', 'Endpoint indisponível neste ambiente.');
      if (!principal || principal.role !== 'manager' || principal.emailVerified !== true || tenant?.ownerUid !== principal.uid) {
        throw new BookingError('permission-denied', 'Gestor proprietário verificado necessário.');
      }
      return true;
    },
  });
}
