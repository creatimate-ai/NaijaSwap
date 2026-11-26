/**
 * NigerSwap - Firebase to Brevo Contact Synchronizer & Importer
 * Queries Firebase Auth + Firestore ('users', 'dealers', 'dealerProfiles')
 * and synchronizes all contacts directly into Brevo marketing lists.
 * 
 * Usage: node services/import-firebase-to-brevo.js
 */

const fs = require('fs');
const path = require('path');
const { brevoService } = require('./brevo-service');

function getFirebaseAuthUsers() {
  const usersPath = path.resolve(__dirname, '..', 'users.json');
  if (fs.existsSync(usersPath)) {
    try {
      const data = JSON.parse(fs.readFileSync(usersPath, 'utf8'));
      return data.users || [];
    } catch (_) {}
  }
  return [];
}

async function getFirebaseToken() {
  const configPath = 'C:/Users/DELL/.config/configstore/firebase-tools.json';
  if (fs.existsSync(configPath)) {
    try {
      const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      if (config.tokens && config.tokens.access_token) return config.tokens.access_token;
      if (config.activeUser && config.tokens && config.tokens[config.activeUser]) {
        return config.tokens[config.activeUser].access_token;
      }
    } catch (_) {}
  }
  return null;
}

function parseFirestoreFields(fields) {
  const obj = {};
  if (!fields) return obj;
  for (const [k, v] of Object.entries(fields)) {
    if (v.stringValue !== undefined) obj[k] = v.stringValue;
    else if (v.booleanValue !== undefined) obj[k] = v.booleanValue;
    else if (v.integerValue !== undefined) obj[k] = Number(v.integerValue);
    else if (v.doubleValue !== undefined) obj[k] = Number(v.doubleValue);
    else if (v.timestampValue !== undefined) obj[k] = v.timestampValue;
  }
  return obj;
}

async function fetchFirestoreCollection(token, collectionName) {
  let docs = [];
  let pageToken = '';
  do {
    let url = `https://firestore.googleapis.com/v1/projects/naijaswap1/databases/(default)/documents/${collectionName}?pageSize=100`;
    if (pageToken) url += `&pageToken=${pageToken}`;
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) break;
    const data = await res.json();
    if (data.documents) {
      docs = docs.concat(data.documents.map(d => ({
        id: d.name.split('/').pop(),
        ...parseFirestoreFields(d.fields)
      })));
    }
    pageToken = data.nextPageToken;
  } while (pageToken);
  return docs;
}

function splitName(displayName) {
  if (!displayName) return { firstName: '', lastName: '' };
  const parts = displayName.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' ')
  };
}

async function syncAllFirebaseContacts() {
  console.log('======================================================');
  console.log('🚀 Synchronizing Firebase Contacts to Brevo...');
  console.log('======================================================\n');

  // 1. Verify Brevo Connection
  const conn = await brevoService.testConnection();
  if (!conn.connected) {
    console.error('❌ Brevo connection failed:', conn.error);
    process.exit(1);
  }
  console.log(`Connected to Brevo as: ${conn.email} (${conn.companyName || 'NigerSwap'})\n`);

  // 2. Fetch Audience Lists
  const listRes = await brevoService.getContactLists();
  const lists = listRes.lists || [];
  const swappersList = lists.find(l => l.name.toLowerCase().includes('swapper'))?.id || 3;
  const dealersList = lists.find(l => l.name.toLowerCase().includes('dealer'))?.id || 4;
  const inventoryList = lists.find(l => l.name.toLowerCase().includes('inventory'))?.id || 5;

  console.log(`Target Lists:`);
  console.log(` - Swappers List ID:          ${swappersList}`);
  console.log(` - Verified Dealers List ID:  ${dealersList}`);
  console.log(` - Inventory Alerts List ID:  ${inventoryList}\n`);

  // 3. Gather Contacts from Firebase Auth & Firestore
  const token = await getFirebaseToken();
  const authUsers = getFirebaseAuthUsers();
  let firestoreUsers = [];
  let firestoreDealers = [];
  let firestoreProfiles = [];

  if (token) {
    console.log('Fetching Firestore documents...');
    firestoreUsers = await fetchFirestoreCollection(token, 'users');
    firestoreDealers = await fetchFirestoreCollection(token, 'dealers');
    firestoreProfiles = await fetchFirestoreCollection(token, 'dealerProfiles');
    console.log(` - Firestore Users:           ${firestoreUsers.length}`);
    console.log(` - Firestore Dealers:         ${firestoreDealers.length}`);
    console.log(` - Firestore Dealer Profiles: ${firestoreProfiles.length}`);
  }
  console.log(` - Firebase Auth Users:       ${authUsers.length}\n`);

  // Map of unified contacts by lowercase email
  const unifiedContacts = new Map();

  // Helper to add or merge
  function recordContact(rawEmail, meta = {}) {
    if (!rawEmail || typeof rawEmail !== 'string') return;
    const email = rawEmail.trim().toLowerCase();
    if (!email || !email.includes('@')) return;

    const existing = unifiedContacts.get(email) || {
      email,
      displayName: '',
      firstName: '',
      lastName: '',
      phone: '',
      role: 'customer',
      storeName: '',
      city: '',
      emailVerified: false
    };

    if (meta.displayName && (!existing.displayName || existing.displayName === 'N/A')) {
      existing.displayName = meta.displayName;
    }
    if (meta.firstName && !existing.firstName) existing.firstName = meta.firstName;
    if (meta.lastName && !existing.lastName) existing.lastName = meta.lastName;
    if (meta.phone && !existing.phone) existing.phone = meta.phone;
    if (meta.role && meta.role !== 'customer') existing.role = meta.role;
    if (meta.storeName && !existing.storeName) existing.storeName = meta.storeName;
    if (meta.city && !existing.city) existing.city = meta.city;
    if (meta.emailVerified) existing.emailVerified = true;

    unifiedContacts.set(email, existing);
  }

  // 1. Ingest Auth users
  authUsers.forEach(u => {
    const { firstName, lastName } = splitName(u.displayName);
    recordContact(u.email, {
      displayName: u.displayName,
      firstName,
      lastName,
      emailVerified: u.emailVerified === true
    });
  });

  // 2. Ingest Firestore users
  firestoreUsers.forEach(u => {
    const { firstName, lastName } = splitName(u.displayName);
    recordContact(u.email, {
      displayName: u.displayName,
      firstName,
      lastName,
      phone: u.phoneNumber,
      role: u.role || (u.isDealer ? 'dealer' : 'customer'),
      emailVerified: u.emailVerified === true
    });
  });

  // 3. Ingest Dealers
  firestoreDealers.forEach(d => {
    const { firstName, lastName } = splitName(d.name || d.storeName);
    recordContact(d.email, {
      displayName: d.name || d.storeName,
      firstName,
      lastName,
      storeName: d.storeName || d.name,
      role: 'dealer',
      city: d.location
    });
  });

  // 4. Ingest Dealer Profiles
  firestoreProfiles.forEach(p => {
    const { firstName, lastName } = splitName(p.contactPerson || p.storeName);
    recordContact(p.businessEmail, {
      displayName: p.storeName || p.contactPerson,
      firstName,
      lastName,
      storeName: p.storeName,
      role: 'dealer',
      city: p.city || p.state
    });
  });

  console.log(`Consolidated ${unifiedContacts.size} unique user contact(s) across Firebase.\n`);

  // 4. Push to Brevo
  let importedCount = 0;
  let updatedCount = 0;
  let errorCount = 0;

  for (const contact of unifiedContacts.values()) {
    const { firstName, lastName } = splitName(contact.displayName || contact.firstName);
    const isDealer = contact.role === 'dealer' || Boolean(contact.storeName);
    
    // Audience list assignment:
    // Every user belongs to Swappers (List 3) and New Inventory Alerts (List 5).
    // Verified dealers also belong to Verified Dealers (List 4).
    const listIds = isDealer ? [swappersList, dealersList, inventoryList] : [swappersList, inventoryList];

    const customAttributes = {
      ROLE: isDealer ? 'dealer' : 'customer',
      FIRSTNAME: contact.firstName || firstName || undefined,
      LASTNAME: contact.lastName || lastName || undefined,
      STORE_NAME: contact.storeName || undefined
    };

    // Format phone number for Brevo SMS / WhatsApp if available
    if (contact.phone && contact.phone.startsWith('+')) {
      customAttributes.SMS = contact.phone;
      customAttributes.WHATSAPP = contact.phone;
    }

    try {
      const res = await brevoService.syncContact({
        email: contact.email,
        firstName: customAttributes.FIRSTNAME || '',
        lastName: customAttributes.LASTNAME || '',
        role: customAttributes.ROLE,
        listIds,
        customAttributes
      });

      if (res.updated) {
        updatedCount++;
        console.log(`  ✓ Updated:  ${contact.email.padEnd(32)} [${customAttributes.ROLE.toUpperCase()}] (${customAttributes.FIRSTNAME || 'User'})`);
      } else {
        importedCount++;
        console.log(`  + Imported: ${contact.email.padEnd(32)} [${customAttributes.ROLE.toUpperCase()}] (${customAttributes.FIRSTNAME || 'User'})`);
      }
    } catch (err) {
      errorCount++;
      console.error(`  ❌ Failed to sync ${contact.email}:`, err.message);
    }
  }

  console.log('\n======================================================');
  console.log(`🎉 Sync Complete! Summary:`);
  console.log(`   - Newly Imported to Brevo: ${importedCount}`);
  console.log(`   - Updated Existing:        ${updatedCount}`);
  console.log(`   - Failed:                  ${errorCount}`);
  console.log(`   - Total Active Contacts:   ${importedCount + updatedCount}`);
  console.log('======================================================\n');

  // Verify final list counts
  const finalContacts = await brevoService.request('/contacts?limit=50');
  console.log(`Total Contacts now in Brevo: ${finalContacts.count}`);
}

if (require.main === module) {
  syncAllFirebaseContacts().catch(err => {
    console.error('Fatal Sync Error:', err);
    process.exit(1);
  });
}

module.exports = { syncAllFirebaseContacts };
