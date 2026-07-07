import { describe, it, expect } from "vitest";
import { can } from "../../src/engine/check";
import type{ Matrix } from "../../src/matrix/types";

describe("can (deny precedence)", () => {
  it("denies even when another rule on the same role allows it", () => {
    const matrix: Matrix = {
      editor: {
        rules: [
          { action: "delete", resource: "article", effect: "allow" },
          { action: "delete", resource: "article", effect: "deny" },
        ],
      },
    };
    expect(can(matrix, ["editor"], "delete", "article")).toBe(false);
  });

  it("deny beats a wildcard allow", () => {
    const matrix: Matrix = {
      admin: {
        rules: [
          { action: "*", resource: "article", effect: "allow" },
          { action: "delete", resource: "article", effect: "deny" },
        ],
      },
    };
    expect(can(matrix, ["admin"], "delete", "article")).toBe(false);
    expect(can(matrix, ["admin"], "update", "article")).toBe(true); // unaffected action still allowed
  });

  it("deny wins regardless of which role carries the allow vs the deny", () => {
    const matrix: Matrix = {
      editor: {
        rules: [{ action: "delete", resource: "article", effect: "allow" }],
      },
      restricted: {
        rules: [{ action: "delete", resource: "article", effect: "deny" }],
      },
    };
    expect(can(matrix, ["editor", "restricted"], "delete", "article")).toBe(false);
    expect(can(matrix, ["restricted", "editor"], "delete", "article")).toBe(false);
  });

  it("deny wins regardless of rule declaration order (deny listed first)", () => {
    const matrix: Matrix = {
      editor: {
        rules: [
          { action: "delete", resource: "article", effect: "deny" },
          { action: "delete", resource: "article", effect: "allow" },
        ],
      },
    };
    expect(can(matrix, ["editor"], "delete", "article")).toBe(false);
  });

  it("deny on one resource does not affect allow on a different resource", () => {
    const matrix: Matrix = {
      editor: {
        rules: [
          { action: "delete", resource: "article", effect: "deny" },
          { action: "delete", resource: "comment", effect: "allow" },
        ],
      },
    };
    expect(can(matrix, ["editor"], "delete", "article")).toBe(false);
    expect(can(matrix, ["editor"], "delete", "comment")).toBe(true);
  });
});