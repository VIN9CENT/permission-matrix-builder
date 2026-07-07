import { describe, it, expect, vi } from "vitest";
import { enforce } from "../src/middleware/enforce";
import type { Matrix } from "../src/matrix/types";

function mockRes() {
  const res: any = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
}

describe("enforce (middleware)", () => {
  const matrix: Matrix = {
    editor: {
      rules: [{ action: "update", resource: "article", effect: "allow", scope: "own" }],
    },
    viewer: {
      rules: [{ action: "read", resource: "article", effect: "allow" }],
    },
  };

  it("calls next() and does not touch res when allowed", async () => {
    const req: any = { user: { id: "user-1", roles: ["viewer"] } };
    const res = mockRes();
    const next = vi.fn();

    const middleware = enforce(matrix, { action: "read", resource: "article" });
    await middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("responds 403 and never calls next() when denied", async () => {
    const req: any = { user: { id: "user-1", roles: ["viewer"] } };
    const res = mockRes();
    const next = vi.fn();

    const middleware = enforce(matrix, { action: "update", resource: "article" });
    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(res.json).toHaveBeenCalledWith({ error: "Forbidden" });
    expect(next).not.toHaveBeenCalled();
  });

  it("allows an own-scoped action when getOwnerId confirms ownership", async () => {
    const req: any = { user: { id: "user-1", roles: ["editor"] } };
    const res = mockRes();
    const next = vi.fn();

    const middleware = enforce(matrix, {
      action: "update",
      resource: "article",
      getOwnerId: async () => "user-1",
    });
    await middleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.status).not.toHaveBeenCalled();
  });

  it("denies an own-scoped action when getOwnerId returns a different user", async () => {
    const req: any = { user: { id: "user-1", roles: ["editor"] } };
    const res = mockRes();
    const next = vi.fn();

    const middleware = enforce(matrix, {
      action: "update",
      resource: "article",
      getOwnerId: async () => "user-2",
    });
    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it("denies when req.user is missing entirely (no roles)", async () => {
    const req: any = {};
    const res = mockRes();
    const next = vi.fn();

    const middleware = enforce(matrix, { action: "read", resource: "article" });
    await middleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
  it("responds 500 when getOwnerId throws, without calling next()", async () => {
  const req: any = { user: { id: "user-1", roles: ["editor"] } };
  const res = mockRes();
  const next = vi.fn();

  const middleware = enforce(matrix, {
    action: "update",
    resource: "article",
    getOwnerId: async () => {
      throw new Error("database connection failed");
    },
  });
  await middleware(req, res, next);

  expect(res.status).toHaveBeenCalledWith(500);
  expect(next).not.toHaveBeenCalled();
});
});