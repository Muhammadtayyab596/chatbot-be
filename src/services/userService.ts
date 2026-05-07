import { stripe } from '../config/stripe';
import { User, UserRole } from '../models/User';
import { Subscription, ACCESS_GRANTING_STATUSES } from '../models/Subscription';

export class UserError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export async function listUsers() {
  return User.find({ deletedAt: null }).sort({ createdAt: -1 });
}

export async function getUserById(id: string) {
  const user = await User.findOne({ _id: id, deletedAt: null });
  if (!user) throw new UserError('User not found', 404);
  return user;
}

export interface UpdateUserInput {
  name?: string;
  role?: UserRole;
}

export async function updateUser(id: string, input: UpdateUserInput) {
  const user = await getUserById(id);
  if (input.name !== undefined) user.name = input.name;
  if (input.role !== undefined) user.role = input.role;
  await user.save();
  return user;
}

// Soft-delete a user. Cancels any active Stripe subscriptions immediately so the
// platform stops billing, then marks the user row deletedAt. Stripe customer
// record is preserved (Stripe doesn't allow hard-delete via API by default
// and keeping it preserves invoice history).
export async function softDeleteUser(id: string, currentUserId: string) {
  if (id === currentUserId) {
    throw new UserError('You cannot delete your own account from the admin panel', 400);
  }

  const user = await getUserById(id);

  const activeSubs = await Subscription.find({
    user: user._id,
    status: { $in: ACCESS_GRANTING_STATUSES },
  });
  for (const sub of activeSubs) {
    try {
      await stripe.subscriptions.cancel(sub.stripeSubscriptionId);
    } catch (err) {
      console.warn(`[user delete] failed to cancel sub ${sub.stripeSubscriptionId}`, err);
    }
  }

  user.deletedAt = new Date();
  await user.save();
  return user;
}
