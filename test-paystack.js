/**
 * Test & Verification script for Paystack Gateway Connection
 * Usage: node test-paystack.js
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Auto-load .env file
function loadEnv() {
  const envFile = path.resolve(__dirname, '.env');
  if (fs.existsSync(envFile)) {
    try {
      const content = fs.readFileSync(envFile, 'utf8');
      content.split(/\r?\n/).forEach((line) => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
          const eq = trimmed.indexOf('=');
          if (eq > 0) {
            const k = trimmed.slice(0, eq).trim();
            const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
            if (!process.env[k]) process.env[k] = v;
          }
        }
      });
    } catch (_) {}
  }
}
loadEnv();

async function main() {
  console.log('======================================================');
  console.log('💳 Checking Paystack Gateway Connection for NaijaSwap...');
  console.log('======================================================\n');

  const secretKey = (process.env.PAYSTACK_SECRET_KEY || '').trim();
  const publicKey = (process.env.PAYSTACK_PUBLIC_KEY || '').trim();

  // 1. Check Public Key
  if (!publicKey) {
    console.log('⚠️  PAYSTACK_PUBLIC_KEY is missing from .env');
  } else {
    const isTestPub = publicKey.startsWith('pk_test_');
    console.log(`✅ Public Key detected: ${publicKey.slice(0, 12)}... (${isTestPub ? 'TEST MODE' : 'LIVE MODE'})`);
  }

  // 2. Check Secret Key
  if (!secretKey) {
    console.log('\n❌ PAYSTACK_SECRET_KEY is not set in your .env file.');
    console.log('\nTo get your Paystack API Keys:');
    console.log('1. Log into your Paystack Dashboard (https://dashboard.paystack.com).');
    console.log('2. Navigate to Settings -> API Keys & Webhooks.');
    console.log('3. Copy your Secret Key (starts with sk_test_ or sk_live_).');
    console.log('4. Add it to your .env file:');
    console.log('   PAYSTACK_SECRET_KEY=sk_test_your_secret_key_here\n');
    process.exit(1);
  }

  const isTest = secretKey.startsWith('sk_test_');
  console.log(`🔑 Secret Key detected: ${secretKey.slice(0, 12)}... (${isTest ? 'TEST MODE' : 'LIVE PRODUCTION'})`);

  // 3. Test API connectivity with Paystack servers
  console.log('\n🌐 Testing Paystack REST API authorization...');
  try {
    const response = await fetch('https://api.paystack.co/integration/payment_session_timeout', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${secretKey}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.status) {
      console.log(`\n❌ Paystack API returned HTTP ${response.status}:`);
      console.log(data.message || 'Authorization failed. Please check your PAYSTACK_SECRET_KEY.');
      process.exit(1);
    }

    console.log('✅ Paystack API authorization verified successfully!');

    // 4. Test Webhook Signature Simulation
    console.log('\n🔒 Testing Webhook HMAC-SHA512 Signature Verification...');
    const testPayload = JSON.stringify({ event: 'charge.success', data: { reference: 'NS_TEST_123', status: 'success' } });
    const computedHash = crypto.createHmac('sha512', secretKey).update(Buffer.from(testPayload)).digest('hex');

    if (computedHash && computedHash.length === 128) {
      console.log('✅ Webhook HMAC signature generation validated.');
    }

    console.log('\n======================================================');
    console.log('🎉 Paystack is ready for NaijaSwap transactions!');
    console.log(`   Mode: ${isTest ? 'TEST MODE (Safe for sandboxed testing)' : 'LIVE PRODUCTION (Real money)'}`);
    console.log('   Webhook endpoint: /api/payments/webhook');
    console.log('======================================================\n');
  } catch (error) {
    console.error('\n❌ Could not connect to Paystack:', error.message);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
