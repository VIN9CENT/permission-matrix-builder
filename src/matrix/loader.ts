import type { Matrix, RoleDefinition } from "./types";
import { ConfigError } from "../errors/config-error";
import { resolveRules } from "./inheritance";

export function loadMatrix(raw: Matrix): Matrix {
  const errors: string[] = [];

  for (const roleName in raw) {
    const role = raw[roleName];

    if (!role || !Array.isArray(role.rules)) {
      errors.push(`Role "${roleName}" is missing a valid "rules" array`);
      continue;
    }

    role.rules.forEach((rule, index) => {
      if (!rule.action) {
        errors.push(`Role "${roleName}" rule #${index}: missing "action"`);
      }
      if (!rule.resource) {
        errors.push(`Role "${roleName}" rule #${index}: missing "resource"`);
      }
      if (rule.effect !== "allow" && rule.effect !== "deny") {
        errors.push(
          `Role "${roleName}" rule #${index}: invalid "effect" (${String(rule.effect)}) — must be "allow" or "deny"`,
        );
      }
      if (
        rule.scope !== undefined &&
        rule.scope !== "own" &&
        rule.scope !== "any"
      ) {
        errors.push(
          `Role "${roleName}" rule #${index}: invalid "scope" (${String(rule.scope)}) — must be "own" or "any"`,
        );
      }
    });

    if (role.extends) {
      for (const parent of role.extends) {
        if (!raw[parent]) {
          errors.push(`Role "${roleName}" extends unknown role "${parent}"`);
        }
      }
    }
  }

  if (errors.length === 0) {
    for (const roleName in raw) {
      try {
        resolveRules(raw, roleName);
      } catch (err) {
        errors.push((err as Error).message);
      }
    }
  }

  if (errors.length > 0) {
    throw new ConfigError(errors);
  }

  const compiled: Matrix = {};
  for (const roleName in raw) {
    const flatRules = resolveRules(raw, roleName);
    const compiledRole: RoleDefinition = { rules: flatRules };
    compiled[roleName] = compiledRole;
  }

  return compiled;
}
