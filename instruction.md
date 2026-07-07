# Sprint 5: Permission Matrix Builder

**Duration:** 2 days
**Format:** Solo · timed · mandatory peer review · one mid-sprint requirement injection
**Trains:** RBAC design, graph traversal for inheritance, API ergonomics, security thinking

## Brief

You have joined a software team whose applications check permissions by hand. Every route handler carries its own `if (user.role === 'admin')` line; some handlers check, some forgot to; last month a contractor deleted records because one endpoint had no check at all. Adding a new role means hunting through dozens of files, and nobody can answer the simple question: who is allowed to do what?

Your task is to build reusable RBAC middleware — a role-based access control library where the entire permission matrix is declared once, in one place, and enforced everywhere: which roles may perform which actions on which resources, with support for users holding multiple roles, wildcard actions, deny rules that override allows, and ownership checks that let a user act on their own resources but not on anyone else's.

This sprint combines the disciplines you've already built: like Sprint 1, you are writing a library other developers consume; like Sprint 3, it enforces at the middleware layer, before any handler runs. The library assumes identity is already established — who the user is and which roles they hold are given to you; authentication is someone else's job. One new idea arrives as a mid-sprint requirement injection: letting roles build on other roles, which turns your flat matrix into a graph you must traverse — and guard.

## Technical Constraints

Students must follow these constraints:

- Do not use an external authorization or RBAC library for the core logic.
- Do not scatter permission checks through route handlers. The matrix is declared once and enforced by the library.
- Do not let any allow rule — including a wildcard — override an explicit deny. Deny always wins.
- Do not allow by default. Anything the matrix does not explicitly allow is denied.
- Do not trust a caller-supplied claim of ownership. Ownership is checked against the resource's actual owner.
- Do not build authentication. The library assumes the user's identity and roles are already established and supplied.
- Do not hardcode the matrix inside the library. The matrix is configuration that the consuming application supplies.
- Do not skip documentation — a DSL without a reference is unusable.

## Functional Requirements

The requirements are grouped into six phases. Build and test each phase before moving to the next — the phases are ordered so that you always have a working checker in your hands, and each rule type lands on top of a foundation that already works. (The final concept, role inheritance, arrives as a requirement injection partway through the sprint; see Extended Requirements.)

### Phase 1 — The library and the matrix DSL

**REQ-001: Create a reusable RBAC library**

Build a library another developer can import to define a permission matrix, ask it questions, and attach it to routes.

Acceptance criteria:
- The library can be imported into another file or project.
- It exposes a clear public API for defining the matrix, checking a permission, and attaching middleware.
- Permission logic is not hardcoded into route handlers or a single script.
- The matrix (configuration) is separate from the enforcement code.
- The code is organized so another developer can understand it.

**REQ-002: Define the permission matrix DSL**

The matrix is declared, not scattered. Design a small declarative format — a DSL (domain-specific language) — that names roles and states which actions each role may perform on which resource types. The syntax is yours to design; its ergonomics are graded.

Acceptance criteria:
- A complete matrix can be declared in one place: roles, actions, resource types.
- A role can carry multiple rules across different resource types.
- The matrix is loaded and validated before enforcement begins.
- A malformed matrix produces a clear configuration error, not a runtime surprise.
- The full DSL syntax is documented in the README.

### Phase 2 — The decision engine

**REQ-003: Enforce allow decisions with default deny**

The core check: given a user (with roles), an action, and a resource type, answer allowed or denied. Anything the matrix does not explicitly allow is denied.

Acceptance criteria:
- A user whose role grants the action on the resource type is allowed.
- A user with no matching rule is denied.
- A user with no roles is denied.
- An action or resource type that appears nowhere in the matrix results in a denial, not a crash.
- The check is callable directly as a function, usable outside HTTP.

**REQ-004: Support multiple roles per user**

Acceptance criteria:
- A user may hold any number of roles.
- The user is allowed if at least one of their roles grants the action (subject to deny rules).
- The same set of roles produces the same decision regardless of order.
- Permissions from different roles accumulate — holding a second role never removes access granted by the first, except through an explicit deny.

### Phase 3 — Wildcards and precedence

**REQ-005: Implement wildcard actions**

A rule may grant all actions on a resource type using a wildcard.

Acceptance criteria:
- A role can hold a wildcard rule granting every action on a resource type.
- A wildcard grant allows actions that were never individually named in the matrix.
- Wildcard rules and specific rules can coexist in one matrix.
- A wildcard allow is still overridden by an explicit deny (REQ-006).
- Wildcard syntax is documented in the DSL reference.

**REQ-006: Deny rules override allows**

The precedence rule at the heart of the matrix: an explicit deny always wins.

Acceptance criteria:
- An explicit deny blocks the action even when another rule allows it.
- A deny beats a wildcard allow.
- Deny wins regardless of which of the user's roles carries the allow and which carries the deny.
- Deny wins regardless of the order in which rules are declared.
- The precedence rule is documented in the README.

### Phase 4 — Ownership

**REQ-007: Per-row ownership checks**

A rule can be scoped to resources the acting user owns. The canonical case from the brief: a user with role `editor` can update their own resources but not anyone else's.

Acceptance criteria:
- A rule can be scoped to "own" resources; the DSL syntax for this scope is the student's to design.
- A user with an own-scoped rule can perform the action on their own resource.
- The same user is denied the same action on a resource owned by someone else.
- Ownership is determined by comparing the resource's actual owner to the acting user — never a caller-supplied flag.
- How a resource exposes its owner to the library is documented.

### Phase 5 — Middleware enforcement

**REQ-008: Enforce as middleware**

The library's checks run at the middleware layer, before any handler.

Acceptance criteria:
- The middleware runs before the route handler on protected routes.
- A denied request is stopped with a forbidden response (403), and the handler never runs.
- An allowed request proceeds to the handler.
- A route declares which action and resource type it requires without duplicating permission logic.
- Own-scoped routes can perform the ownership check — the middleware has a documented way to obtain the resource's owner.

### Phase 6 — Tests and documentation

**REQ-009: Tests covering all rule types**

Every rule type the matrix supports is proven with edge cases, in both directions.

Acceptance criteria:
- Multiple-role evaluation has at least 5 edge-case tests.
- Wildcard actions have at least 5 edge-case tests.
- Deny-over-allow precedence has at least 5 edge-case tests, including deny versus wildcard.
- Ownership checks have at least 5 edge-case tests, including own versus someone else's resource.
- Tests include both allowed and denied outcomes.
- Tests run from a documented command.

**REQ-010: Provide a README.md with the matrix DSL documented**

Written for another developer, not for the instructor.

Acceptance criteria:
- The README explains what the library does and how to run the tests.
- It contains a full DSL reference: declaring roles, rules, wildcards, deny rules, and ownership scope.
- It shows how to check a permission directly and how to attach the middleware to a route.
- It documents the precedence rule (deny over allow) and the default (deny).
- It includes at least 3 usage examples.

## Suggested Build Order

You are building this from scratch, so follow this path. Build and test each phase before starting the next.

1. **Design the DSL first (Phase 1).** Sketch how a matrix is declared, then make the library load and validate a small example. Don't enforce anything yet — a loaded, validated matrix is the milestone.
2. **The decision engine (Phase 2).** Single-role allow with default deny first; then multiple roles. Prove that no-match means denied before adding anything clever.
3. **Wildcards, then deny (Phase 3).** Add wildcard grants, then implement precedence — and aim your tests straight at the collision: a wildcard allow against an explicit deny. That's the case most attempts get wrong.
4. **Ownership (Phase 4).** Add the own-scope. The brief's editor example is your test case: update own article → allowed; update someone else's → denied.
5. **Middleware last (Phase 5).** Keep it a thin wrapper — the logic stays in the library, the middleware just calls it and speaks HTTP.
6. **When the injection lands (Extended).** Treat inheritance as resolving a role into its full rule set by walking the `extends` chain — a graph traversal. Do the walk, and the cycle check, in the matrix loader, not the request path: a visited set catches a cycle at load time, which is exactly where the brief demands it.
7. **Tests and README throughout (Phase 6).** Cover each rule type as you finish it, not all at the end — the DSL reference in particular is easiest written while the syntax is fresh.

## README.md Must Include

The README must include the following sections:

```
# Permission Matrix Builder
## What This Library Does
## Installation
## Running Tests
## Defining the Matrix (DSL Reference)
## Checking a Permission
## Attaching the Middleware
## Multiple Roles
## Wildcard Actions
## Deny Rules and Precedence
## Ownership Checks
## Role Inheritance
## Known Limitations
```

## Grading Criteria

| Area | Weight |
|---|---|
| Deny-over-allow precedence and default-deny correctness | 20% |
| Multiple-role and wildcard evaluation | 20% |
| Per-row ownership checks | 15% |
| Matrix DSL design and API ergonomics | 15% |
| Role inheritance and configuration-time cycle detection | 10% |
| Edge-case testing across all rule types | 10% |
| Middleware enforcement | 5% |
| README and DSL documentation | 5% |

## Assessment Questions

During review, students should be able to answer:

1. Why does an explicit deny override every allow, even a wildcard? What kind of mistake does that precedence defend against?
2. A user holds three roles. Walk through exactly how a check resolves — and why the order of their roles cannot change the answer.
3. What happens when no rule in the matrix matches a request, and why is that the right default for security middleware?
4. How does your ownership check determine that a resource belongs to the acting user? Why can't the caller simply assert ownership?
5. Show the DSL entry for "editors can update their own articles but can delete nothing." How does your syntax express the own-scope and the deny?
6. How is a role that extends another resolved into its full set of rules? What kind of data structure is the inheritance relationship?
7. Why must circular inheritance be rejected at configuration time rather than at request time? What would the runtime failure look like if it weren't?
8. Can a child role deny something its parent allows? What does your library do, and why?
9. How would another team add a brand-new resource type and a new role without touching your library's code?
10. On an incoming request to an own-scoped route, where does your middleware get the resource's owner from?

## Extended Requirements (Mid-Sprint Injection)

**EXT-001: Role inheritance**

*Functional · Normal · Injected*

Real permission systems don't repeat themselves: an admin is everything an editor is, plus more. Roles can extend other roles.

Done when:
- A role can extend another and gains all the parent's rules.
- Inheritance resolves through multi-level chains (A extends B, B extends C).
- A role's own rules combine with inherited rules.
- Deny still overrides allow after inheritance resolves — a child can deny what its parent allows.
- The extension syntax is documented in the DSL reference.

**EXT-002: Reject circular inheritance at configuration time**

*Functional · Normal · Injected*

A cycle in the inheritance graph is caught when the matrix loads — never discovered by a request.

Done when:
- A cycle (A extends B, B extends A) is detected and rejected at configuration time.
- A role extending itself is rejected.
- The configuration error names the roles in the cycle.
- No runtime request ever triggers cycle handling.
- A valid multi-level chain still loads.
- ≥3 edge-case tests cover inheritance, including multi-level resolution and a rejected cycle.

## Full Requirements Reference

**REQ-001 — Create a reusable RBAC library** *(Normal)*
Build a library that another developer can import to define a permission matrix, ask it questions, and attach it to routes.
Done when: the library can be imported into another file or project; it exposes a clear public API for defining the matrix, checking a permission, and attaching middleware; permission logic is not hardcoded into route handlers or a single script; the matrix (configuration) is separate from the enforcement code; the code is organized so that another developer can understand it.

**REQ-002 — Define the permission matrix DSL** *(Functional · High)*
Design a small declarative format (a DSL) that names roles and states which actions each role may perform on which resource types, declared in one place. The syntax is the student's; its ergonomics are graded.
Done when: a complete matrix can be declared in one place: roles, actions, resource types; a role can carry multiple rules across different resource types; the matrix is loaded and validated before enforcement begins; a malformed matrix produces a clear configuration error, not a runtime surprise; the full DSL syntax is documented in the README.

**REQ-003 — Enforce allow decisions with default deny** *(Security · Critical)*
The core check: given a user (with roles), an action, and a resource type, answer allowed or denied. Anything the matrix does not explicitly allow is denied.
Done when: a user whose role grants the action on the resource type is allowed; a user with no matching rule is denied; a user with no roles is denied; an action or resource type absent from the matrix results in a denial, not a crash; the check is callable directly as a function, usable outside HTTP.

**REQ-004 — Support multiple roles per user** *(Functional · High)*
Done when: a user may hold any number of roles; the user is allowed if at least one role grants the action (subject to deny rules); the same set of roles produces the same decision regardless of order; permissions accumulate — a second role never removes access granted by the first, except through an explicit deny.

**REQ-005 — Implement wildcard actions** *(Functional · High)*
A rule may grant all actions on a resource type using a wildcard.
Done when: a role can hold a wildcard rule granting every action on a resource type; a wildcard grant allows actions never individually named in the matrix; wildcard and specific rules coexist in one matrix; a wildcard allow is still overridden by an explicit deny; wildcard syntax is documented in the DSL reference.

**REQ-006 — Deny rules override allows** *(Security · Critical)*
The precedence rule at the heart of the matrix: an explicit deny always wins.
Done when: an explicit deny blocks the action even when another rule allows it; a deny beats a wildcard allow; deny wins regardless of which role carries the allow and which carries the deny; deny wins regardless of rule declaration order; the precedence rule is documented in the README.

**REQ-007 — Per-row ownership checks** *(Security · High)*
A rule can be scoped to resources the acting user owns. Canonical case: an editor can update their own resources but not anyone else's.
Done when: a rule can be scoped to "own" resources (DSL syntax is the student's); a user with an own-scoped rule can act on their own resource; the same user is denied the same action on someone else's resource; ownership compares the resource's actual owner to the acting user — never a caller-supplied flag; how a resource exposes its owner is documented.

**REQ-008 — Enforce as middleware** *(Functional · High)*
Checks run at the middleware layer, before any handler.
Done when: the middleware runs before the route handler on protected routes; a denied request is stopped with 403 and the handler never runs; an allowed request proceeds to the handler; a route declares its required action and resource type without duplicating permission logic; own-scoped routes have a documented way to obtain the resource's owner.

**REQ-009 — Tests covering all rule types** *(Testing · High)*
Every rule type is proven with edge cases, in both directions.
Done when: multiple-role evaluation has ≥5 edge-case tests; wildcard actions have ≥5 edge-case tests; deny-over-allow has ≥5 edge-case tests, including deny vs wildcard; ownership has ≥5 edge-case tests, including own vs someone else's resource; tests include both allowed and denied outcomes; tests run from a documented command.

**REQ-010 — Provide a README.md with the matrix DSL documented** *(Documentation · Normal)*
Written for another developer.
Done when: it explains what the library does and how to run the tests; it contains a full DSL reference: roles, rules, wildcards, deny, ownership scope; it shows checking a permission directly and attaching the middleware; it documents deny-over-allow precedence and the deny default; it includes ≥3 usage examples.