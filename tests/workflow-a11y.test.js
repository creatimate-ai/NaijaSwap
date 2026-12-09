const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const request = require('supertest');
const express = require('express');

const docStore = new Map();

function makeDocRef(docPath) {
  return {
    _path: docPath,
    collection: jest.fn((name) => makeCollectionRef(`${docPath}/${name}`)),
    get: jest.fn(async () => {
      const val = docStore.get(docPath);
      return {
        exists: Boolean(val),
        id: docPath.split('/').pop(),
        data: () => val
      };
    }),
    set: jest.fn(async (payload) => {
      const prev = docStore.get(docPath) || {};
      docStore.set(docPath, { ...prev, ...payload });
      return true;
    }),
    update: jest.fn(async (payload) => {
      const prev = docStore.get(docPath) || {};
      docStore.set(docPath, { ...prev, ...payload });
      return true;
    }),
    delete: jest.fn(async () => {
      docStore.delete(docPath);
      return true;
    })
  };
}

function makeCollectionRef(colPath) {
  return {
    _path: colPath,
    doc: jest.fn((id) => makeDocRef(`${colPath}/${id}`)),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    get: jest.fn(async () => ({ empty: true, size: 0, docs: [] })),
    add: jest.fn(async (payload) => {
      const id = `added_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      docStore.set(`${colPath}/${id}`, payload);
      return { id };
    })
  };
}

const mockFirestore = {
  collection: jest.fn((name) => makeCollectionRef(name)),
  batch: jest.fn(() => ({
    update: jest.fn(),
    commit: jest.fn().mockResolvedValue(true)
  }))
};

const mockVerifyIdToken = jest.fn(async (token) => {
  if (token === 'customer-token') return { uid: 'cust_1', email: 'cust@example.com', name: 'Ada' };
  if (token === 'dealer-token') return { uid: 'dealer_1', email: 'dealer@example.com', name: 'Dealer Shop' };
  if (token === 'tech-token') return { uid: 'tech_1', email: 'tech@example.com', role: 'technician' };
  if (token === 'admin-token') return { uid: 'admin_1', email: 'admin@example.com', admin: true };
  throw new Error('Invalid token');
});

jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => [{ name: '[DEFAULT]' }]),
  initializeApp: jest.fn(),
  cert: jest.fn(() => ({}))
}));
jest.mock('firebase-admin/auth', () => ({
  getAuth: jest.fn(() => ({ verifyIdToken: mockVerifyIdToken }))
}));
jest.mock('firebase-admin/firestore', () => ({
  getFirestore: jest.fn(() => mockFirestore),
  FieldValue: { serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP') }
}));

const apiRouter = require('../api-server');
const app = express();
app.use(express.json({
  limit: '1mb',
  verify: (req, res, buf) => { req.rawBody = buf; }
}));
app.use(apiRouter);

describe('Workflow, Security & Accessibility Verification Suite', () => {
  const OLD_ENV = process.env;

  beforeEach(() => {
    docStore.clear();
    process.env = {
      ...OLD_ENV,
      PAYSTACK_SECRET_KEY: 'sk_test_123',
      ENABLE_TESTING_MODE: 'false'
    };
  });

  afterAll(() => {
    process.env = OLD_ENV;
  });

  describe('Transaction Workflow Fixes', () => {
    it('synchronizes topupAmount when customer accepts a dealer counter-offer', async () => {
      docStore.set('swapRequests/swap_100', {
        customerUid: 'cust_1',
        dealerUid: 'dealer_1',
        status: 'countered',
        topupAmount: 200000,
        counterOffer: 165000,
        paymentStatus: 'unpaid',
        targetDevice: { model: 'iPhone 15 Pro' }
      });

      const res = await request(app)
        .post('/api/swap/status')
        .set('Authorization', 'Bearer customer-token')
        .send({ requestId: 'swap_100', status: 'accepted' });

      expect(res.statusCode).toBe(200);
      const updated = docStore.get('swapRequests/swap_100');
      expect(updated.status).toBe('accepted');
      expect(updated.topupAmount).toBe(165000);
    });

    it('rejects inspection when SafeSwap handshake code mismatches', async () => {
      docStore.set('swapRequests/swap_200', {
        customerUid: 'cust_1',
        dealerUid: 'dealer_1',
        status: 'hub_booked',
        safeSwapCode: 'NS-849201'
      });

      const res = await request(app)
        .post('/api/swap/inspection')
        .set('Authorization', 'Bearer tech-token')
        .send({
          requestId: 'swap_200',
          passed: true,
          safeSwapCode: 'NS-111111'
        });

      expect(res.statusCode).toBe(403);
      expect(res.body.error).toMatch(/SafeSwap handshake code does not match/i);
    });

    it('supports hub visit scheduling and rescheduling via /api/swap/schedule', async () => {
      docStore.set('swapRequests/swap_300', {
        customerUid: 'cust_1',
        dealerUid: 'dealer_1',
        status: 'accepted'
      });

      const res = await request(app)
        .post('/api/swap/schedule')
        .set('Authorization', 'Bearer customer-token')
        .send({
          requestId: 'swap_300',
          appointmentDate: '2026-12-05',
          appointmentTimeSlot: 'Afternoon (1:00 PM - 4:00 PM)',
          hubName: 'Computer Village Hub, Ikeja'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('hub_booked');
      expect(docStore.get('swapRequests/swap_300').hubBooking.appointmentDate).toBe('2026-12-05');
    });

    it('supports post-inspection price adjustment by dealer via /api/swap/post-inspection-adjust', async () => {
      docStore.set('swapRequests/swap_400', {
        customerUid: 'cust_1',
        dealerUid: 'dealer_1',
        status: 'under_inspection',
        topupAmount: 120000
      });

      const res = await request(app)
        .post('/api/swap/post-inspection-adjust')
        .set('Authorization', 'Bearer dealer-token')
        .send({
          requestId: 'swap_400',
          revisedTopup: 145000,
          reason: 'Aftermarket battery detected at bench'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.status).toBe('countered');
      expect(res.body.counterOffer).toBe(145000);
      expect(docStore.get('swapRequests/swap_400').postInspectionAdjusted).toBe(true);
    });

    it('decrements listing stock when handover completes swap and avoids duplicate payouts', async () => {
      docStore.set('listings/list_1', {
        storeOwnerUid: 'dealer_1',
        quantityInStock: 1,
        status: 'active'
      });
      docStore.set('swapRequests/swap_500', {
        customerUid: 'cust_1',
        dealerUid: 'dealer_1',
        dealerConfirmed: true,
        status: 'inspection_passed',
        topupAmount: 90000,
        paymentStatus: 'paid',
        escrowStatus: 'held_in_escrow',
        targetListingId: 'list_1',
        targetDevice: { listingId: 'list_1', model: 'iPhone 14 Pro' }
      });

      const res = await request(app)
        .post('/api/swap/confirm-handover')
        .set('Authorization', 'Bearer customer-token')
        .send({ requestId: 'swap_500', confirmed: true });

      expect(res.statusCode).toBe(200);
      expect(docStore.get('swapRequests/swap_500').status).toBe('completed');
      expect(docStore.get('listings/list_1').quantityInStock).toBe(0);
      expect(docStore.get('listings/list_1').status).toBe('out_of_stock');
    });

    it('processes admin escrow refund via /api/payments/refund', async () => {
      const originalFetch = global.fetch;
      global.fetch = jest.fn().mockResolvedValueOnce({
        ok: true,
        json: async () => ({ status: true, data: { id: 99, status: 'pending' } })
      });

      docStore.set('swapRequests/swap_600', {
        customerUid: 'cust_1',
        dealerUid: 'dealer_1',
        paymentStatus: 'paid',
        escrowStatus: 'held_in_escrow',
        paymentReference: 'NS-ESCROW-REF-600'
      });

      const res = await request(app)
        .post('/api/payments/refund')
        .set('Authorization', 'Bearer admin-token')
        .send({ requestId: 'swap_600', reason: 'Inspection failed at hub' });

      expect(res.statusCode).toBe(200);
      expect(res.body.paymentStatus).toBe('refunded');
      expect(docStore.get('swapRequests/swap_600').escrowStatus).toBe('refunded');
      global.fetch = originalFetch;
    });

    it('activates Market Leader annual subscription dynamically via Paystack webhook', async () => {
      const secret = 'sk_test_123';
      const bodyData = JSON.stringify({
        event: 'charge.success',
        data: {
          reference: 'NS-LEADER-ANNUAL-1',
          amount: 24900000,
          metadata: {
            type: 'dealer_subscription',
            plan: 'leader',
            billingCycle: 'annual',
            dealerUid: 'dealer_1'
          }
        }
      });
      const sig = crypto.createHmac('sha512', secret).update(Buffer.from(bodyData)).digest('hex');

      const res = await request(app)
        .post('/api/payments/webhook')
        .set('x-paystack-signature', sig)
        .set('Content-Type', 'application/json')
        .send(bodyData);

      expect(res.statusCode).toBe(200);
      const sub = docStore.get('dealerSubscriptions/dealer_1');
      expect(sub.plan).toBe('leader');
      expect(sub.billingCycle).toBe('annual');
      expect(sub.amount).toBe(249000);
    });
  });

  describe('Security & Accessibility Baseline Verification', () => {
    const rootDir = path.join(__dirname, '..');

    it('hardens firestore.rules against open admin/technician privileges and client payment spoofing', () => {
      const rules = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
      expect(rules).not.toMatch(/function isAdmin\(\)\s*\{\s*return isSignedIn\(\);\s*\}/);
      expect(rules).not.toMatch(/function isTechnician\(\)\s*\{\s*return isSignedIn\(\);\s*\}/);
      expect(rules).toContain("get(/databases/$(database)/documents/dealerVerification/$(request.auth.uid)).data.status == 'approved'");
    });

    it('ensures dealer-verification.html never saves raw NIN to localStorage and dealer-requests.html enforces strict SafeSwap handshake', () => {
      const verifHtml = fs.readFileSync(path.join(rootDir, 'dealer-verification.html'), 'utf8');
      expect(verifHtml).not.toContain("localStorage.setItem('naijaswap_dealer_nin_' + uid, data.nin)");

      const reqHtml = fs.readFileSync(path.join(rootDir, 'dealer-requests.html'), 'utf8');
      expect(reqHtml).not.toContain('inputDigits.length >= 6');
      expect(reqHtml).not.toContain('e.g. ${req.safeSwapCode}');
    });

    it('enforces WCAG baseline across core CSS and HTML files', () => {
      const dashCss = fs.readFileSync(path.join(rootDir, 'css', 'dashboard.css'), 'utf8');
      const authCss = fs.readFileSync(path.join(rootDir, 'css', 'auth.css'), 'utf8');
      const stylesCss = fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8');
      const varsCss = fs.readFileSync(path.join(rootDir, 'css', 'variables.css'), 'utf8');

      [dashCss, authCss, stylesCss, varsCss].forEach(css => {
        expect(css).toContain(':focus-visible');
        expect(css).toContain('prefers-reduced-motion');
        expect(css).toContain('.skip-link');
      });

      const chatHtml = fs.readFileSync(path.join(rootDir, 'chat.html'), 'utf8');
      expect(chatHtml).not.toContain('user-scalable=no');
      expect(chatHtml).toContain('aria-live="polite"');

      ['dashboard.html', 'my-swaps.html', 'certificate.html', 'subscription.html'].forEach(file => {
        const html = fs.readFileSync(path.join(rootDir, file), 'utf8');
        expect(html).toMatch(/<main\b/);
        expect(html).toMatch(/<h1\b/);
        expect(html).toContain('js/a11y-ui.js');
      });

      expect(fs.existsSync(path.join(rootDir, 'sw.js'))).toBe(true);
      expect(fs.existsSync(path.join(rootDir, 'js', 'a11y-ui.js'))).toBe(true);
    });
  });
});
