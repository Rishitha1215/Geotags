const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const Stripe = require('stripe');
const stripe = Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_mock');

router.post('/create-checkout-session', protect, async (req, res) => {
  try {
    const { planId } = req.body;
    
    // In a real implementation, you'd map planId to Stripe Price IDs
    const priceId = planId === 'premium' ? 'price_premium_mock' : 'price_basic_mock';
    
    // Create a mocked checkout session for demonstration
    // Since we don't have a real Stripe key, we'll return a mock URL
    if (process.env.STRIPE_SECRET_KEY === 'sk_test_mock' || !process.env.STRIPE_SECRET_KEY) {
      return res.json({ 
        url: `http://localhost:5173/payment-success?session_id=mock_session_${Date.now()}` 
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/pricing`,
      client_reference_id: req.user._id.toString(),
    });

    res.json({ url: session.url });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/webhook', express.raw({type: 'application/json'}), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const userId = session.client_reference_id;
    // Update user subscription status in DB
    const User = require('../models/User');
    await User.findByIdAndUpdate(userId, { 
      subscriptionPlan: 'premium',
      subscriptionStatus: 'active'
    });
  }

  res.send();
});

module.exports = router;
