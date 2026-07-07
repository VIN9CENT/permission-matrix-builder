import { describe, it, expect } from "vitest";
import { loadMatrix } from "../../src/matrix/loader";
import { ConfigError } from "../../src/errors/config-error";
import type { Matrix } from "../../src/matrix/types";

describe("loadMatrix", () => {
  it("loads a well-formed matrix without throwing", () => {
    const matrix: Matrix = {
      editor: {
        rules: [
          {
            action: "update",
            resource: "article",
            effect: "allow",
            scope: "own",
          },
          { action: "delete", resource: "article", effect: "deny" },
        ],
      },
      viewer: {
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
    };

    expect(() => loadMatrix(matrix)).not.toThrow();
    expect(loadMatrix(matrix)).toStrictEqual(matrix);
  });

  it("throws when a role's rules is missing or not an array", () => {
    const matrix = {
      editor: {} as any,
    } as Matrix;

    expect(() => loadMatrix(matrix)).toThrow(ConfigError);
    expect(() => loadMatrix(matrix)).toThrow(/missing a valid "rules" array/);
  });

  it("throws when a rule is missing action", () => {
    const matrix: Matrix = {
      editor: {
        rules: [{ resource: "article", effect: "allow" } as any],
      },
    };

    expect(() => loadMatrix(matrix)).toThrow(/missing "action"/);
  });

  it("throws when a rule is missing resource", () => {
    const matrix: Matrix = {
      editor: {
        rules: [{ action: "update", effect: "allow" } as any],
      },
    };

    expect(() => loadMatrix(matrix)).toThrow(/missing "resource"/);
  });

  it("throws when a rule has an invalid effect", () => {
    const matrix: Matrix = {
      editor: {
        rules: [
          { action: "update", resource: "article", effect: "alow" as any },
        ],
      },
    };

    expect(() => loadMatrix(matrix)).toThrow(/invalid "effect"/);
  });

  it("throws when a rule has an invalid scope", () => {
    const matrix: Matrix = {
      editor: {
        rules: [
          {
            action: "update",
            resource: "article",
            effect: "allow",
            scope: "everyone" as any,
          },
        ],
      },
    };

    expect(() => loadMatrix(matrix)).toThrow(/invalid "scope"/);
  });

  it("throws when a role extends a role that does not exist", () => {
    const matrix: Matrix = {
      editor: {
        extends: ["superadmin"],
        rules: [{ action: "read", resource: "article", effect: "allow" }],
      },
    };

    expect(() => loadMatrix(matrix)).toThrow(
      /extends unknown role "superadmin"/,
    );
  });

  it("collects all problems into a single error instead of failing on the first one", () => {
    const matrix: Matrix = {
      editor: {
        extends: ["ghost"],
        rules: [
          { resource: "article", effect: "allow" } as any,
          { action: "delete", effect: "nope" as any } as any,
        ],
      },
    };

    try {
      loadMatrix(matrix);
      expect.fail("expected loadMatrix to throw");
    } catch (err) {
      expect(err).toBeInstanceOf(ConfigError);
      const configError = err as ConfigError;
      expect(configError.issues.length).toBeGreaterThanOrEqual(4);
      expect(
        configError.issues.some((i) => i.includes('missing "action"')),
      ).toBe(true);
      expect(
        configError.issues.some((i) => i.includes('missing "resource"')),
      ).toBe(true);
      expect(
        configError.issues.some((i) => i.includes('invalid "effect"')),
      ).toBe(true);
      expect(configError.issues.some((i) => i.includes("unknown role"))).toBe(
        true,
      );
    }
  });
});
