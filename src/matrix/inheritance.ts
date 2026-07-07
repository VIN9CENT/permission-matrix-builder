import type { Matrix, Rule } from "./types";

export function resolveRules(
  matrix: Matrix,
  roleName: string,
  visited: string[] = []
): Rule[] {
  if (visited.includes(roleName)) {
    const cycle = [...visited, roleName].join(" -> ");
    throw new Error(`Circular inheritance detected: ${cycle}`);
  }

  const role = matrix[roleName];
  if (!role) {
    return [];
  }

  const nextVisited = [...visited, roleName];
  let inherited: Rule[] = [];

  if (role.extends) {
    for (const parent of role.extends) {
      inherited = inherited.concat(resolveRules(matrix, parent, nextVisited));
    }
  }

  return [...inherited, ...role.rules];
}