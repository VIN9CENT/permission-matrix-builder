import { describe, it, expect } from "vitest";
import { can } from "../../src/engine/check";
import type{ Matrix } from "../../src/matrix/types";

describe("can (multiple roles)", () => {
  const matrix: Matrix = {
    editor: {
      rules: [{ action: "update", resource: "article", effect: "allow" }],
    },
    viewer: {
      rules: [{ action: "read", resource: "article", effect: "allow" }],
    },
    commenter: {
      rules: [{ action: "create", resource: "comment", effect: "allow" }],
    },
  };

  it("allows when only one of several roles grants the action", () => {
    expect(can(matrix, ["editor", "viewer"], "update", "article")).toBe(true);
  });

  it("allows an action granted by a different role in the same set", () => {
    expect(can(matrix, ["editor", "viewer"], "read", "article")).toBe(true);
  });

  it("produces the same result regardless of role order", () => {
    const forward = can(matrix, ["editor", "viewer"], "update", "article");
    const reversed = can(matrix, ["viewer", "editor"], "update", "article");
    expect(forward).toBe(reversed);
    expect(forward).toBe(true);
  });

  it("does not let an additional role remove access already granted", () => {
    const withOnlyViewer = can(matrix, ["viewer"], "read", "article");
    const withViewerAndEditor = can(matrix, ["viewer", "editor"], "read", "article");
    expect(withOnlyViewer).toBe(true);
    expect(withViewerAndEditor).toBe(true);
  });

  it("accumulates permissions across three distinct roles", () => {
    expect(can(matrix, ["editor", "viewer", "commenter"], "update", "article")).toBe(true);
    expect(can(matrix, ["editor", "viewer", "commenter"], "read", "article")).toBe(true);
    expect(can(matrix, ["editor", "viewer", "commenter"], "create", "comment")).toBe(true);
  });

  it("denies when none of the user's roles grant the action", () => {
    expect(can(matrix, ["viewer", "commenter"], "update", "article")).toBe(false);
  });

  it("denies when the user holds multiple unrelated roles and none match", () => {
    expect(can(matrix, ["viewer", "commenter"], "delete", "article")).toBe(false);
  });
});