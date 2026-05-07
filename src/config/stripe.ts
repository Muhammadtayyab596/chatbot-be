import Stripe from 'stripe';
import { env } from './env';

if (!env.STRIPE_SECRET_KEY) {
  throw new Error('STRIPE_SECRET_KEY is required. Set it in your .env file.');
}

export const stripe = new Stripe(env.STRIPE_SECRET_KEY);
