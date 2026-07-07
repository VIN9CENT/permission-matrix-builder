# Permission Matrix Builder

## What This Library Does

A role-based access control (RBAC) library for Express/TypeScript apps. Instead of
scattering `if (user.role === 'admin')` checks through route handlers, you declare
a single permission matrix — which roles can do what, to which resources — and
enforce it everywhere with one middleware function.

Supports: multiple roles per user, wildcard actions, deny rules that override
allows, ownership-scoped rules, and role inheritance.

## Installation

```bash
npm install
```

## Running Tests

```bash
npx vitest run
```

## Defining the Matrix (DSL Reference)

The matrix is a plain object: **role name → rules that role holds.**

```ts
import { Matrix } from "permission-matrix-builder";

const matrix: Matrix = {
  viewer: {
    rules: [{ action: "read", resource: "article", effect: "allow" }],
  },
  editor: {
    extends: ["viewer"],
    rules: [
      { action: "update", resource: "article", effect: "allow", scope: "own" },
      { action: "delete", resource: "article", effect: "deny" },
    ],
  },
};
```

| Field | Type | Required | Meaning |
|---|---|---|---|
| `action` | `string` | yes | Action being allowed/denied. `"*"` = all actions. |
| `resource` | `string` | yes | Resource type the rule applies to. |
| `effect` | `"allow"` \| `"deny"` | yes | Grants or blocks the action. |
| `scope` | `"own"` \| `"any"` | no | Restricts to owned resources. Defaults to `"any"`. |
| `extends` | `string[]` | no | Names of parent roles this role inherits rules from. |

### Loading

`loadMatrix()` validates the matrix and throws a `ConfigError` listing **all**
problems found — missing fields, invalid `effect`/`scope`, an `extends` target
that doesn't exist, or circular inheritance.

```ts
import { loadMatrix } from "permission-matrix-builder";

const validated = loadMatrix(matrix); // throws ConfigError if invalid
```

## Checking a Permission

Use `can()` directly wherever you need a yes/no answer, independent of HTTP:

```ts
import { can } from "permission-matrix-builder";

can(matrix, ["editor"], "update", "article", {
  userId: "user-1",
  resourceOwnerId: "user-1",
}); // true or false
```

## Attaching the Middleware

`enforce()` is a factory — call it once per route with the matrix and the
action/resource that route requires:

```ts
import { enforce } from "permission-matrix-builder";

router.put(
  "/articles/:id",
  enforce(matrix, {
    action: "update",
    resource: "article",
    getOwnerId: async (req) => {
      const article = await db.articles.findById(req.params.id);
      return article?.ownerId;
    },
  }),
  updateArticleHandler
);
```

A denied request receives `403 { error: "Forbidden" }` and the handler never
runs. An allowed request calls `next()` and proceeds normally.

`getOwnerId` is only needed for routes with `scope: "own"` rules — omit it for
routes that don't use ownership scoping.

## Multiple Roles

A user can hold any number of roles. They're allowed if **at least one** role
grants the action (subject to deny rules), regardless of role order:

```ts
can(matrix, ["viewer", "editor"], "update", "article"); // checks both roles
```

Holding an additional role never removes access already granted by another —
only an explicit deny can take permission away.

## Wildcard Actions

`action: "*"` grants every action on a resource type:

```ts
{ action: "*", resource: "article", effect: "allow" }
```

Wildcard and specific rules can coexist. A wildcard allow is still overridden
by an explicit deny (see below).

## Deny Rules and Precedence

An explicit `deny` always wins — over a specific allow, over a wildcard allow,
regardless of which role carries which rule or the order rules are declared in:

```ts
{ action: "*", resource: "article", effect: "allow" },
{ action: "delete", resource: "article", effect: "deny" }
// delete is denied; every other action is still allowed
```

Anything the matrix doesn't explicitly allow is **denied by default** — an
unrecognized role, action, or resource type never crashes and never allows.

## Ownership Checks

A rule scoped to `"own"` only matches when the acting user is the resource's
actual owner:

```ts
{ action: "update", resource: "article", effect: "allow", scope: "own" }
```

Ownership is never taken from a caller-supplied claim — the middleware's
`getOwnerId` callback looks up the resource's real owner (e.g. via a database
query), and `can()` compares that against the acting user's ID.

## Role Inheritance

A role can `extend` one or more other roles and gains all of their rules,
including through multi-level chains (A extends B, B extends C):

```ts
viewer: { rules: [...] },
editor: { extends: ["viewer"], rules: [...] },
admin: { extends: ["editor"], rules: [...] }
// admin has its own rules plus everything editor and viewer grant
```

A child role can deny what a parent allows — deny-over-allow precedence still
applies after inheritance resolves. Circular inheritance (a role extending
itself, or A/B extending each other) is rejected at `loadMatrix()` time with a
`ConfigError` naming the roles involved — never discovered at request time.

## Known Limitations

- Resource types and actions are plain strings with no central registry, so
  a typo in a route's `action`/`resource` (e.g. `"artcle"`) fails silently as
  a denial rather than a configuration error, since the library can't
  distinguish "typo" from "intentionally unmatched."