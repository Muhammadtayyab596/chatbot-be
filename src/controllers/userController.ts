import { Request, Response, NextFunction } from 'express';
import { listUsers, updateUser, softDeleteUser, UserError } from '../services/userService';
import { publicUser } from '../services/authService';
import { UserRole } from '../models/User';

export async function getAllUsers(_req: Request, res: Response, next: NextFunction) {
  try {
    const users = await listUsers();
    res.json({ users: users.map(publicUser) });
  } catch (err) {
    next(err);
  }
}

export async function patchUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, role } = req.body as { name?: string; role?: UserRole };

    if (role !== undefined && role !== 'user' && role !== 'admin') {
      return res.status(400).json({ error: 'role must be "user" or "admin"' });
    }
    if (name !== undefined && (typeof name !== 'string' || name.trim().length === 0)) {
      return res.status(400).json({ error: 'name must be a non-empty string' });
    }

    const user = await updateUser(req.params.id, { name: name?.trim(), role });
    res.json({ user: publicUser(user) });
  } catch (err) {
    if (err instanceof UserError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await softDeleteUser(req.params.id, req.user!.id);
    res.json({ user: publicUser(user) });
  } catch (err) {
    if (err instanceof UserError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}
