export function seedEndpointEnabled({ emulator, environment, projectId, enabled, allowedProjects }) {
  return emulator === true
    && enabled === true
    && ['dev', 'hom'].includes(environment)
    && allowedProjects?.[environment] === projectId;
}
