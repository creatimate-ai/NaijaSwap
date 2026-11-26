/**
 * NigerSwap - Automated Marketing Campaign Dispatcher for Brevo
 * Programmatically creates, configures, and broadcasts campaigns:
 * 1. "New Inventory Drop Alert" to all subscribers (List 5)
 * 2. "Merchant Operations & Swap Hub Guide" to verified dealers (List 4)
 * 
 * Usage: node services/dispatch-campaigns.js
 */

const { brevoService } = require('./brevo-service');

const APP_URL = 'https://naijaswap.web.app';
const SENDER = {
  name: 'Naija Swap',
  email: 'naijaswap.app@gmail.com'
};

function buildInventoryCampaignHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>New Verified Inventory Drop</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
          
          <!-- HEADER -->
          <tr>
            <td style="background: linear-gradient(135deg, #064e3b 0%, #059669 100%); padding: 32px 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 26px; font-weight: 800; letter-spacing: -0.5px;">NaijaSwap</h1>
              <p style="color: #a7f3d0; margin: 6px 0 0; font-size: 13px; font-weight: 500; text-transform: uppercase; letter-spacing: 1px;">Verified Device Marketplace</p>
            </td>
          </tr>

          <!-- HERO BANNER -->
          <tr>
            <td style="padding: 32px 24px 20px; text-align: center;">
              <span style="background-color: #ecfdf5; color: #047857; font-size: 12px; font-weight: 700; padding: 6px 14px; border-radius: 20px; text-transform: uppercase; letter-spacing: 0.5px;">🔥 Fresh Verified Drop</span>
              <h2 style="font-size: 22px; color: #0f172a; margin: 16px 0 8px; font-weight: 700;">Top Grade Devices Ready for Swap or Cash</h2>
              <p style="font-size: 15px; color: #64748b; line-height: 1.6; margin: 0 0 24px;">
                Physical inspections completed across our Computer Village, Ikeja, and Oshodi hubs. Escrow protection guaranteed on every deal.
              </p>
            </td>
          </tr>

          <!-- INVENTORY CARDS -->
          <tr>
            <td style="padding: 0 24px 24px;">
              
              <!-- ITEM 1 -->
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px; padding: 14px;">
                <tr>
                  <td>
                    <div style="font-weight: 700; font-size: 16px; color: #0f172a;">iPhone 16 Pro Max</div>
                    <div style="font-size: 13px; color: #64748b;">Grade A+ • Pristine • Factory Unlocked</div>
                  </td>
                  <td align="right">
                    <div style="font-size: 16px; font-weight: 800; color: #059669;">₦1,930,000</div>
                    <div style="font-size: 11px; color: #047857; font-weight: 600;">Trade-in Supported</div>
                  </td>
                </tr>
              </table>

              <!-- ITEM 2 -->
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px; padding: 14px;">
                <tr>
                  <td>
                    <div style="font-weight: 700; font-size: 16px; color: #0f172a;">Samsung Galaxy S24 Ultra</div>
                    <div style="font-size: 13px; color: #64748b;">Grade A • Titanium Gray • 512GB</div>
                  </td>
                  <td align="right">
                    <div style="font-size: 16px; font-weight: 800; color: #059669;">₦1,270,000</div>
                    <div style="font-size: 11px; color: #047857; font-weight: 600;">Trade-in Supported</div>
                  </td>
                </tr>
              </table>

              <!-- ITEM 3 -->
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px; padding: 14px;">
                <tr>
                  <td>
                    <div style="font-weight: 700; font-size: 16px; color: #0f172a;">iPhone 16</div>
                    <div style="font-size: 13px; color: #64748b;">Grade A • Black • 128GB</div>
                  </td>
                  <td align="right">
                    <div style="font-size: 16px; font-weight: 800; color: #059669;">₦1,230,000</div>
                    <div style="font-size: 11px; color: #047857; font-weight: 600;">Trade-in Supported</div>
                  </td>
                </tr>
              </table>

              <!-- ITEM 4 -->
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px; padding: 14px;">
                <tr>
                  <td>
                    <div style="font-weight: 700; font-size: 16px; color: #0f172a;">iPhone 14 Pro Max</div>
                    <div style="font-size: 13px; color: #64748b;">Grade A • Deep Purple • 256GB</div>
                  </td>
                  <td align="right">
                    <div style="font-size: 16px; font-weight: 800; color: #059669;">₦910,000</div>
                    <div style="font-size: 11px; color: #047857; font-weight: 600;">Trade-in Supported</div>
                  </td>
                </tr>
              </table>

              <!-- ITEM 5 -->
              <table role="presentation" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 12px; padding: 14px;">
                <tr>
                  <td>
                    <div style="font-weight: 700; font-size: 16px; color: #0f172a;">iPhone 13 Pro Max</div>
                    <div style="font-size: 13px; color: #64748b;">Grade A • Sierra Blue • 128GB</div>
                  </td>
                  <td align="right">
                    <div style="font-size: 16px; font-weight: 800; color: #059669;">₦745,000</div>
                    <div style="font-size: 11px; color: #047857; font-weight: 600;">Trade-in Supported</div>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- PRIMARY CTA -->
          <tr>
            <td style="padding: 0 24px 32px; text-align: center;">
              <a href="${APP_URL}/store.html" style="display: inline-block; background-color: #059669; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 8px; box-shadow: 0 2px 4px rgba(5, 150, 105, 0.2);">
                Explore All Devices on NaijaSwap &rarr;
              </a>
              <div style="margin-top: 14px;">
                <a href="${APP_URL}/iphone-swap.html" style="font-size: 13px; color: #059669; font-weight: 600; text-decoration: none;">
                  Want to trade in your current phone? Calculate value here &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- TRUST BADGES -->
          <tr>
            <td style="background-color: #f8fafc; padding: 20px 24px; border-top: 1px solid #e2e8f0; text-align: center;">
              <table role="presentation" width="100%">
                <tr>
                  <td align="center" style="font-size: 12px; color: #475569; font-weight: 600;">
                    🛡️ Verified Escrow Protection &nbsp;•&nbsp; 📍 Physical Store Inspection &nbsp;•&nbsp; ⚡ Instant Payouts
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="padding: 24px 16px; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.6;">
              <p style="margin: 0 0 8px;">NaijaSwap — Nigeria's Premier Phone Swapping & Verified Dealer Marketplace</p>
              <p style="margin: 0 0 8px;">
                You are receiving this update because you are subscribed to NaijaSwap Inventory Alerts.<br/>
                <a href="{{ unsubscribe }}" style="color: #64748b; text-decoration: underline;">Unsubscribe</a> &nbsp;|&nbsp; 
                <a href="{{ mirror }}" style="color: #64748b; text-decoration: underline;">View in browser</a>
              </p>
              <p style="margin: 8px 0 0; font-size: 11px;">&copy; 2026 NaijaSwap Nigeria. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildDealerCampaignHtml() {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>NaijaSwap Verified Dealer Hub Update</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color: #f1f5f9; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05); border: 1px solid #e2e8f0;">
          
          <!-- HEADER -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px 24px; text-align: center;">
              <h1 style="color: #ffffff; margin: 0; font-size: 24px; font-weight: 800;">NaijaSwap Merchant Network</h1>
              <p style="color: #38bdf8; margin: 6px 0 0; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 1px;">Verified Dealer Operations</p>
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td style="padding: 32px 24px 20px;">
              <h2 style="font-size: 20px; color: #0f172a; margin: 0 0 12px; font-weight: 700;">Partner Update: Streamlined Customer Trade-Ins & Escrow</h2>
              <p style="font-size: 15px; color: #475569; line-height: 1.6; margin: 0 0 20px;">
                Dear Verified Dealer Partner,
              </p>
              <p style="font-size: 15px; color: #475569; line-height: 1.6; margin: 0 0 20px;">
                Customer swap requests and buy outright inquiries are being routed to your verified location. Here are 3 quick operational guidelines to maximize your deal conversion:
              </p>

              <div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 16px; border-radius: 4px; margin-bottom: 16px;">
                <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">1. Respond to Swap Requests in Minutes</div>
                <div style="font-size: 14px; color: #64748b; line-height: 1.5;">Customers prefer dealers who respond with instant cash difference valuations or counter-offers.</div>
              </div>

              <div style="background-color: #f8fafc; border-left: 4px solid #059669; padding: 16px; border-radius: 4px; margin-bottom: 16px;">
                <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">2. Zero-Risk Escrow Guarantee</div>
                <div style="font-size: 14px; color: #64748b; line-height: 1.5;">Never release a phone without seeing the Escrow Funded status on your dashboard. Customer funds are held securely until verification.</div>
              </div>

              <div style="background-color: #f8fafc; border-left: 4px solid #d97706; padding: 16px; border-radius: 4px; margin-bottom: 24px;">
                <div style="font-weight: 700; color: #0f172a; margin-bottom: 4px;">3. Instant SafeSwap Certificate</div>
                <div style="font-size: 14px; color: #64748b; line-height: 1.5;">Upon completion, click "Mark Swap Completed" to generate the customer's legal ownership certificate and trigger immediate payment release.</div>
              </div>

              <div style="text-align: center; margin: 30px 0 10px;">
                <a href="${APP_URL}/dealer-dashboard.html" style="display: inline-block; background-color: #0f172a; color: #ffffff; font-size: 15px; font-weight: 700; text-decoration: none; padding: 14px 32px; border-radius: 8px;">
                  Open Dealer Dashboard &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color: #f8fafc; padding: 24px 16px; text-align: center; font-size: 12px; color: #94a3b8; border-top: 1px solid #e2e8f0; line-height: 1.6;">
              <p style="margin: 0 0 8px;">NaijaSwap — Official Dealer Operations Support</p>
              <p style="margin: 0 0 8px;">
                You received this because you are an authorized verified dealer on NaijaSwap.<br/>
                <a href="{{ unsubscribe }}" style="color: #64748b; text-decoration: underline;">Unsubscribe</a> &nbsp;|&nbsp; 
                <a href="{{ mirror }}" style="color: #64748b; text-decoration: underline;">View in browser</a>
              </p>
              <p style="margin: 8px 0 0; font-size: 11px;">&copy; 2026 NaijaSwap Nigeria. All rights reserved.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function dispatchAllCampaigns() {
  console.log('======================================================');
  console.log('🚀 Launching Brevo Marketing Campaigns...');
  console.log('======================================================\n');

  // Verify connection
  const conn = await brevoService.testConnection();
  if (!conn.connected) {
    throw new Error(`Brevo connection error: ${conn.error}`);
  }
  console.log(`Connected to Brevo as: ${conn.email}\n`);

  // ------------------------------------------------------------------
  // 1. CAMPAIGN 1: Inventory Drop (List ID: 5 - 17 subscribers)
  // ------------------------------------------------------------------
  console.log('1. Creating Campaign: "🔥 New Verified Inventory Drop on NigerSwap!"');
  const campaign1Payload = {
    name: 'New Verified Inventory Drop - Nov 2026',
    subject: '🔥 Fresh Verified Drop: iPhone 16 Pro Max, S24 Ultra & Top Phones Available for Swap!',
    sender: SENDER,
    type: 'classic',
    htmlContent: buildInventoryCampaignHtml(),
    recipients: {
      listIds: [5] // NigerSwap - New Inventory Alerts (17 subscribers)
    }
  };

  const created1 = await brevoService.request('/emailCampaigns', {
    method: 'POST',
    body: campaign1Payload
  });
  console.log(`   ✓ Campaign Created! ID: ${created1.id}`);

  console.log(`   Sending Campaign ${created1.id} immediately...`);
  await brevoService.sendCampaignNow(created1.id);
  console.log(`   ✅ Campaign 1 DISPATCHED to all 17 Inventory Alert subscribers!\n`);

  // ------------------------------------------------------------------
  // 2. CAMPAIGN 2: Dealer Merchant Operations (List ID: 4 - 5 dealers)
  // ------------------------------------------------------------------
  console.log('2. Creating Campaign: "🏪 Dealer Partner Hub: Merchant Operations & Swap Routing"');
  const campaign2Payload = {
    name: 'Dealer Partner Operations Update - Nov 2026',
    subject: '🏪 Dealer Partner Bulletin: Managing Customer Trade-Ins & Escrow Releases',
    sender: SENDER,
    type: 'classic',
    htmlContent: buildDealerCampaignHtml(),
    recipients: {
      listIds: [4] // NigerSwap - Verified Dealers (5 subscribers)
    }
  };

  const created2 = await brevoService.request('/emailCampaigns', {
    method: 'POST',
    body: campaign2Payload
  });
  console.log(`   ✓ Campaign Created! ID: ${created2.id}`);

  console.log(`   Sending Campaign ${created2.id} immediately...`);
  await brevoService.sendCampaignNow(created2.id);
  console.log(`   ✅ Campaign 2 DISPATCHED to all 5 Verified Dealers!\n`);

  console.log('======================================================');
  console.log('🎉 BOTH CAMPAIGNS SUCCESSFULLY LAUNCHED!');
  console.log('======================================================\n');
}

if (require.main === module) {
  dispatchAllCampaigns().catch(err => {
    console.error('Campaign Dispatch Error:', err.message, err.details || '');
    process.exit(1);
  });
}

module.exports = { dispatchAllCampaigns };
