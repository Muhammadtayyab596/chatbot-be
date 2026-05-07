import { Request, Response } from 'express';
import { constructEvent, handleStripeEvent, WebhookError } from '../services/webhookService';

export async function stripeWebhook(req: Request, res: Response) {
  let event;
  try {
    event = constructEvent(req.body as Buffer, req.headers['stripe-signature']);
  } catch (err) {
    const status = err instanceof WebhookError ? err.status : 400;
    const message = err instanceof Error ? err.message : 'Webhook error';
    return res.status(status).send(message);
  }

  try {
    const result = await handleStripeEvent(event);
    res.json(result);
  } catch (err) {
    // Return 500 so Stripe retries — do not consume the event on processing failure.
    console.error('[stripe webhook] failed to process event', event.id, err);
    res.status(500).json({ error: 'Webhook handler failed' });
  }
}
