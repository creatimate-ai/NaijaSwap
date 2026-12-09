const fs = require('fs');
const path = require('path');
const request = require('supertest');
const express = require('express');

const docDataByPath = new Map();
const messageDocs = [];

function makeSnapshot(data) {
  return {
    exists: Boolean(data),
    data: () => data
  };
}

function makeRef(refPath) {
  return {
    _path: refPath,
    collection: jest.fn((name) => makeRef(refPath ? `${refPath}/${name}` : name)),
    doc: jest.fn((id) => makeRef(refPath ? `${refPath}/${id}` : id)),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    get: jest.fn(() => {
      if (refPath.endsWith('/messages')) {
        return Promise.resolve({
          docs: messageDocs.map((m, idx) => ({
            id: m.id || `msg_${idx}`,
            data: () => m
          }))
        });
      }
      if (refPath === 'emailLogs') {
        return Promise.resolve({ empty: true, docs: [] });
      }
      return Promise.resolve(makeSnapshot(docDataByPath.get(refPath) || null));
    }),
    set: jest.fn().mockResolvedValue(true),
    add: jest.fn((payload) => {
      mockAddSpy(payload);
      return Promise.resolve({ id: 'msg_new_1', payload });
    })
  };
}

const mockAddSpy = jest.fn();
const mockFirestore = makeRef('');

const mockVerifyIdToken = jest.fn().mockImplementation((token) => {
  if (token === 'valid-dealer-token') {
    return Promise.resolve({ uid: 'dealer_123', email: 'john.personal@example.com', name: 'John Personal' });
  }
  if (token === 'valid-customer-token') {
    return Promise.resolve({ uid: 'cust_456', email: 'ada@example.com', name: 'Ada Customer' });
  }
  return Promise.reject(new Error('Invalid token'));
});

jest.mock('firebase-admin/app', () => ({
  getApps: jest.fn(() => [{ name: '[DEFAULT]' }]),
  initializeApp: jest.fn(),
  cert: jest.fn(() => ({ type: 'test-credential' }))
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
app.use(express.json());
app.use(apiRouter);

describe('Dealer Chat Store Name Enforcement', () => {
  beforeEach(() => {
    docDataByPath.clear();
    messageDocs.length = 0;
    mockAddSpy.mockClear();
    mockFirestore.collection.mockClear();
    mockFirestore.doc.mockClear();

    docDataByPath.set('swapRequests/swap_1', {
      customerUid: 'cust_456',
      customerName: 'Ada Customer',
      dealerUid: 'dealer_123',
      storeName: 'Partner Store Hub',
      targetDevice: { model: 'iPhone 15 Pro' }
    });
    docDataByPath.set('dealerProfiles/dealer_123', {
      storeOwnerUid: 'dealer_123',
      storeName: 'Banex Gadget Hub',
      contactPerson: 'John Personal'
    });
    docDataByPath.set('users/dealer_123', {
      uid: 'dealer_123',
      displayName: 'John Personal',
      email: 'john.personal@example.com',
      shopName: 'Banex Gadget Hub'
    });
    docDataByPath.set('users/cust_456', {
      uid: 'cust_456',
      displayName: 'Ada Customer',
      email: 'ada@example.com'
    });
  });

  it('POST /api/swap/messages uses dealer store name instead of personal senderName', async () => {
    const res = await request(app)
      .post('/api/swap/messages')
      .set('Authorization', 'Bearer valid-dealer-token')
      .send({
        requestId: 'swap_1',
        senderName: 'John Personal',
        text: 'Device is available at our hub.'
      });

    expect(res.statusCode).toBe(200);
    expect(res.body.senderRole).toBe('dealer');
    expect(res.body.senderName).toBe('Banex Gadget Hub');
    expect(mockAddSpy).toHaveBeenCalledWith(expect.objectContaining({
      senderUid: 'dealer_123',
      senderRole: 'dealer',
      senderName: 'Banex Gadget Hub',
      text: 'Device is available at our hub.'
    }));
  });

  it('GET /api/swap/messages normalizes legacy dealer messages to store name', async () => {
    messageDocs.push(
      {
        id: 'm1',
        senderUid: 'dealer_123',
        senderRole: 'dealer',
        senderName: 'John Personal',
        text: 'Hello, come to the store.'
      },
      {
        id: 'm2',
        senderUid: 'cust_456',
        senderRole: 'customer',
        senderName: 'Ada Customer',
        text: 'Okay, on my way.'
      }
    );

    const res = await request(app)
      .get('/api/swap/messages?requestId=swap_1')
      .set('Authorization', 'Bearer valid-customer-token');

    expect(res.statusCode).toBe(200);
    expect(res.body.messages).toHaveLength(2);
    expect(res.body.messages[0].senderName).toBe('Banex Gadget Hub');
    expect(res.body.messages[1].senderName).toBe('Ada Customer');
  });

  it('client chat files resolve store name via profile helpers and avoid personal displayName for dealers', () => {
    const chatHtml = fs.readFileSync(path.join(__dirname, '..', 'chat.html'), 'utf8');
    const inboxHtml = fs.readFileSync(path.join(__dirname, '..', 'inbox.html'), 'utf8');
    const mySwapsHtml = fs.readFileSync(path.join(__dirname, '..', 'my-swaps.html'), 'utf8');
    const profileJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'profile.js'), 'utf8');
    const authJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'auth.js'), 'utf8');
    const autofillJs = fs.readFileSync(path.join(__dirname, '..', 'js', 'user-autofill.js'), 'utf8');

    expect(profileJs).toContain('export async function getEffectiveStoreName');
    expect(profileJs).toContain('export function getCachedStoreName');
    expect(chatHtml).toContain('resolveSenderIdentity');
    expect(chatHtml).toContain('getEffectiveStoreName');
    expect(inboxHtml).toContain('getEffectiveStoreName');
    expect(mySwapsHtml).toContain('getEffectiveStoreName');
    expect(authJs).toContain('if (globalHeaderName) globalHeaderName.textContent = effectiveName;');
    expect(autofillJs).not.toContain("user.displayName + \"'s Store\"");
  });
});
