import { describe, it, expect } from "vitest";
import { can } from "../../src/engine/check";
import type{ Matrix } from "../../src/matrix/types";

describe("can (wildcards)", () => {
  const matrix: Matrix = {
    admin: {
      rules: [{ action: "*", resource: "article", effect: "allow" }],
    },
  };

  it("allows any action via a wildcard rule", () => {
    expect(can(matrix, ["admin"], "update", "article")).toBe(true);
    expect(can(matrix, ["admin"], "delete", "article")).toBe(true);
    expect(can(matrix, ["admin"], "publish", "article")).toBe(true);
  });

  it("allows actions never individually named in the matrix", () => {
    expect(can(matrix, ["admin"], "archive", "article")).toBe(true);
  });

  it("denies wildcard action on a resource type it doesn't cover", () => {
    expect(can(matrix, ["admin"], "update", "comment")).toBe(false);
  });

  it("lets wildcard and specific rules coexist in one matrix", () => {
    const mixedMatrix: Matrix = {
      moderator: {
        rules: [
          { action: "*", resource: "comment", effect: "allow" },
          { action: "read", resource: "article", effect: "allow" },
        ],
      },
    };
    expect(can(mixedMatrix, ["moderator"], "delete", "comment")).toBe(true);
    expect(can(mixedMatrix, ["moderator"], "read", "article")).toBe(true);
    expect(can(mixedMatrix, ["moderator"], "delete", "article")).toBe(false);
  });

  it("still denies when no role has a matching wildcard", () => {
    expect(can(matrix, ["viewer"], "update", "article")).toBe(false);
  });
});