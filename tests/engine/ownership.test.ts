import { describe, it, expect } from "vitest";
import { can } from "../../src/engine/check";
import type { Matrix } from "../../src/matrix/types";

describe("can (ownership)", () => {
  const matrix: Matrix = {
    editor: {
      rules: [{ action: "update", resource: "article", effect: "allow", scope: "own" }],
    },
  };

  it("allows a user to act on their own resource", () => {
    expect(
      can(matrix, ["editor"], "update", "article", {
        userId: "user-1",
        resourceOwnerId: "user-1",
      })
    ).toBe(true);
  });

  it("denies the same user acting on someone else's resource", () => {
    expect(
      can(matrix, ["editor"], "update", "article", {
        userId: "user-1",
        resourceOwnerId: "user-2",
      })
    ).toBe(false);
  });

  it("denies when no ownership info is provided at all", () => {
    expect(can(matrix, ["editor"], "update", "article")).toBe(false);
  });

  it("denies when userId is provided but resourceOwnerId is missing", () => {
    expect(can(matrix, ["editor"], "update", "article", { userId: "user-1" })).toBe(false);
  });

  it("an own-scoped deny still blocks even when another role would allow it", () => {
    const mixedMatrix: Matrix = {
      editor: {
        rules: [{ action: "update", resource: "article", effect: "deny", scope: "own" }],
      },
      admin: {
        rules: [{ action: "update", resource: "article", effect: "allow", scope: "any" }],
      },
    };
    expect(
      can(mixedMatrix, ["editor", "admin"], "update", "article", {
        userId: "user-1",
        resourceOwnerId: "user-1",
      })
    ).toBe(false); // deny wins, even from a different role
  });

  it("still applies an own-scoped deny when the user is the owner", () => {
    const denyOwnMatrix: Matrix = {
      editor: {
        rules: [
          { action: "delete", resource: "article", effect: "allow", scope: "any" },
          { action: "delete", resource: "article", effect: "deny", scope: "own" },
        ],
      },
    };
    expect(
      can(denyOwnMatrix, ["editor"], "delete", "article", {
        userId: "user-1",
        resourceOwnerId: "user-1",
      })
    ).toBe(false);
  });

  it("scope 'any' allows acting on any resource regardless of owner", () => {
    const anyScopeMatrix: Matrix = {
      admin: {
        rules: [{ action: "update", resource: "article", effect: "allow", scope: "any" }],
      },
    };
    expect(
      can(anyScopeMatrix, ["admin"], "update", "article", {
        userId: "user-1",
        resourceOwnerId: "user-99",
      })
    ).toBe(true);
  });
});