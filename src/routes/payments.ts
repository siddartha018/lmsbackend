import express, { Request, Response } from 'express';
import { prisma } from '../index';
import { stripe } from '../config/stripe';
import { body, validationResult } from 'express-validator';
import { Decimal } from '@prisma/client/runtime/library';

const router = express.Router();

// Create payment intent
router.post('/create-payment-intent', [
  body('courseId').isInt().withMessage('Valid course ID is required'),
], async (req: Request, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { courseId } = req.body;

    // Get course details
    const course = await prisma.course.findUnique({
      where: { id: courseId },
    });

    if (!course) {
      return res.status(404).json({ error: 'Course not found' });
    }

    const price = Number(course.price);
    if (isNaN(price) || price <= 0) {
      return res.status(400).json({ error: 'Invalid course price' });
    }

    // Create payment intent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(price * 100), // Convert to cents
      currency: 'usd',
      metadata: {
        courseId: course.id.toString(),
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ error: 'Error creating payment intent' });
  }
});

// Webhook to handle successful payments
router.post('/webhook', express.raw({ type: 'application/json' }), async (req: Request, res: Response) => {
  const sig = req.headers['stripe-signature'];

  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(400).json({ error: 'Missing stripe signature or webhook secret' });
  }

  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object as any;
      const courseId = parseInt(paymentIntent.metadata.courseId);

      // Create enrollment
      await prisma.enrollment.create({
        data: {
          userId: paymentIntent.metadata.userId,
          courseId: courseId,
        },
      });
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(400).json({ error: 'Webhook error' });
  }
});

export default router; 