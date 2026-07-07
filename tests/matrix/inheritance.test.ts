import { describe, it, expect } from "vitest";
import { loadMatrix } from "../../src/matrix/loader";
import { can } from "../../src/engine/check";
import { ConfigError } from "../../src/errors/config-error";
import type { Matrix } from "../../src/matrix/types";

describe("role inheritance", () => {
  it("a role gains all of its parent's rules", () => {
    const raw: Matrix = {
      viewer: {
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
      editor: {
        extends: ["viewer"],
        rules: [{ action: "update", resource: "article", effect: "allow" }],
      },
    };

    const matrix = loadMatrix(raw);

    expect(can(matrix, ["editor"], "read", "article")).toBe(true);
    expect(can(matrix, ["editor"], "update", "article")).toBe(true);
  });

  it("resolves multi-level inheritance chains (A extends B extends C)", () => {
    const raw: Matrix = {
      viewer: {
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
      editor: {
        extends: ["viewer"],
        rules: [{ action: "update", resource: "article", effect: "allow" }],
      },
      admin: {
        extends: ["editor"],
        rules: [{ action: "delete", resource: "article", effect: "allow" }],
      },
    };

    const matrix = loadMatrix(raw);

    expect(can(matrix, ["admin"], "read", "article")).toBe(true);
    expect(can(matrix, ["admin"], "update", "article")).toBe(true);
    expect(can(matrix, ["admin"], "delete", "article")).toBe(true);
  });

  it("a child role can deny what its parent allows", () => {
    const raw: Matrix = {
      editor: {
        rules: [{ action: "delete", resource: "article", effect: "allow" }],
      },
      "restricted-editor": {
        extends: ["editor"],
        rules: [{ action: "delete", resource: "article", effect: "deny" }],
      },
    };

    const matrix = loadMatrix(raw);

    expect(can(matrix, ["restricted-editor"], "delete", "article")).toBe(false);
  });

  it("rejects a role that extends itself", () => {
    const raw: Matrix = {
      editor: {
        extends: ["editor"],
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
    };

    expect(() => loadMatrix(raw)).toThrow(ConfigError);
    expect(() => loadMatrix(raw)).toThrow(/Circular inheritance/);
  });

  it("rejects a two-role inheritance cycle (A extends B, B extends A)", () => {
    const raw: Matrix = {
      a: {
        extends: ["b"],
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
      b: {
        extends: ["a"],
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
    };

    expect(() => loadMatrix(raw)).toThrow(ConfigError);
    expect(() => loadMatrix(raw)).toThrow(/Circular inheritance/);
  });

  it("still loads a valid multi-level chain alongside an unrelated cycle-free role", () => {
    const raw: Matrix = {
      viewer: {
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
      editor: {
        extends: ["viewer"],
        rules: [{ action: "update", resource: "article", effect: "allow" }],
      },
      commenter: {
        rules: [{ action: "create", resource: "comment", effect: "allow" }],
      },
    };

    expect(() => loadMatrix(raw)).not.toThrow();
  });
});