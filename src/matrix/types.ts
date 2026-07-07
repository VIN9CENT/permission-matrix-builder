export type Effect = "allow" | "deny";
export type Scope = "own" | "any";

export interface Rule {
  action: string;
  resource: string;
  effect: Effect;
  scope?: Scope;
}
export interface RoleDefinition {
  extends?: string[];
  rules: Rule[];
}

export type Matrix = Record<string, RoleDefinition>;
