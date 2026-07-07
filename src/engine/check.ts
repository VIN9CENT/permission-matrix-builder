import type { Matrix } from "../matrix/types";

interface CheckOptions {
  userId?: string | undefined;
  resourceOwnerId?: string | undefined;
}

export function can(
  matrix: Matrix,
  roles: string[],
  action: string,
  resource: string,
  options: CheckOptions = {}
): boolean {
  if (!roles || !Array.isArray(roles) || roles.length === 0) return false;
  if (!action || !resource) return false;

  let allowed = false;

  for (const roleName of roles) {
    const role = matrix[roleName];
    if (!role) continue;

    for (const rule of role.rules) {
      const actionMatches = rule.action === action || rule.action === "*";
      const resourceMatches = rule.resource === resource;

      if (!actionMatches || !resourceMatches) continue;

      if (rule.scope === "own") {
        const isOwner =
          options.userId !== undefined &&
          options.resourceOwnerId !== undefined &&
          options.userId === options.resourceOwnerId;

        if (!isOwner) continue;
      }

      if (rule.effect === "deny") {
        return false;
      }

      if (rule.effect === "allow") {
        allowed = true;
      }
    }
  }

  return allowed;
}