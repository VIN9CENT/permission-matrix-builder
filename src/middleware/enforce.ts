import type { Request, Response, NextFunction } from "express";
import type { Matrix } from "../matrix/types";
import { can } from "../engine/check";

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    roles: string[];
  };
}

interface EnforceOptions {
  action: string;
  resource: string;
  getOwnerId?: (req: AuthenticatedRequest) => string | undefined | Promise<string | undefined>;
}

export function enforce(matrix: Matrix, options: EnforceOptions) {
  const { action, resource, getOwnerId } = options;

  return async function (req: AuthenticatedRequest, res: Response, next: NextFunction) {
    const roles = req.user?.roles ?? [];
    const userId = req.user?.id;

    if (!req.user) {
      console.warn(
        "[permission-matrix-builder] enforce() ran with no req.user — did auth middleware run first? Denying by default."
      );
    }

    let resourceOwnerId: string | undefined;

    if (getOwnerId) {
      try {
        resourceOwnerId = await getOwnerId(req);
      } catch (err) {
        return res.status(500).json({
          error: "Failed to resolve resource owner for permission check.",
        });
      }
    }

    const allowed = can(matrix, roles, action, resource, {
      userId,
      resourceOwnerId,
    });

    if (!allowed) {
      return res.status(403).json({ error: "Forbidden" });
    }

    next();
  };
}