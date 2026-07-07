import { describe, it, expect } from "vitest";
import { can } from "../../src/engine/check";
import type{ Matrix } from "../../src/matrix/types";

describe("can (single role, default deny)", () => {
  const matrix: Matrix = {
    editor: {
      rules: [{ action: "update", resource: "article", effect: "allow" }],
    },
    viewer: {
      rules: [{ action: "read", resource: "article", effect: "allow" }],
    },
  };

  it("allows a user whose role grants the action on the resource", () => {
    expect(can(matrix, ["editor"], "update", "article")).toBe(true);
  });

  it("denies a user whose role has no matching rule", () => {
    expect(can(matrix, ["viewer"], "update", "article")).toBe(false);
  });

  it("denies a user with no roles", () => {
    expect(can(matrix, [], "update", "article")).toBe(false);
  });

  it("denies when the action doesn't exist anywhere in the matrix", () => {
    expect(can(matrix, ["editor"], "archive", "article")).toBe(false);
  });

  it("denies when the resource type doesn't exist anywhere in the matrix", () => {
    expect(can(matrix, ["editor"], "update", "comment")).toBe(false);
  });

  it("denies when the role itself doesn't exist in the matrix", () => {
    expect(can(matrix, ["ghost-role"], "update", "article")).toBe(false);
  });
});