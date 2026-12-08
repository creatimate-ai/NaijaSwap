/**
 * NaijaSwap - Centralized Data & Marketplace Controller
 * Handles persistent state for Swapper browsing and Store/Dealer inventory management.
 */
import { auth, db, doc, getDoc, setDoc, deleteDoc, collection, getDocs, query, where, orderBy, limit } from './firebase-config.js';
import { createReviewBackend, saveSwapperDeviceBackend } from './backend-api.js';
import { uploadToCloudinary } from './cloudinary-config.js';
import { BRANDS_AND_MODELS as IMPORTED_BRANDS_AND_MODELS, lookupDeviceSpecs } from './device-specs.js';

const STORAGE_KEYS = {
  LISTINGS: 'naijaswap_marketplace_listings',
  SWAP_REQUESTS: 'naijaswap_swap_requests',
  ACTIVITY_LOG: 'naijaswap_activity_log',
  NOTIFICATIONS: 'naijaswap_user_notifications',
  USER_DEVICES: 'naijaswap_user_devices',
  REVIEWS: 'naijaswap_reviews',
  INITIALIZED: 'naijaswap_data_initialized_v4'
};

const SWAP_STATUS_ALIASES = {
  pending: 'pending',
  reviewed: 'reviewed',
  accepted: 'accepted',
  countered: 'countered',
  hub_booked: 'hub_booked',
  under_inspection: 'under_inspection',
  inspection_passed: 'inspection_passed',
  completed: 'completed',
  rejected: 'rejected',
  declined: 'rejected',
  cancelled: 'cancelled'
};

function normalizeSwapStatus(status) {
  const normalized = String(status || 'pending').trim().toLowerCase();
  return SWAP_STATUS_ALIASES[normalized] || (normalized ? normalized : 'pending');
}

function safeSetItem(key, value) {
  const str = typeof value === 'string' ? value : JSON.stringify(value);
  try {
    localStorage.setItem(key, str);
  } catch (err) {
    if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
      console.warn(`[LocalStorage QuotaExceeded] Safe fallback active for key: ${key}`);
      try {
        if (Array.isArray(value)) {
          const trimmed = value.map(item => {
            if (typeof item === 'object' && item !== null) {
              const { deviceMedia, mediaFiles, backImage, accessoriesImage, damageDisclosure, ...rest } = item;
              return rest;
            }
            return item;
          }).slice(0, 30);
          localStorage.setItem(key, JSON.stringify(trimmed));
        } else {
          localStorage.removeItem(STORAGE_KEYS.ACTIVITY_LOG);
          localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
          localStorage.setItem(key, str);
        }
      } catch (_) {
        console.warn(`[LocalStorage QuotaExceeded] Could not write to local storage key: ${key}`);
      }
    }
  }
}

function mapRemoteListing(snapshot) {
  const data = snapshot.data() || {};
  const storeId = data.storeId || data.storeOwnerUid || data.dealerUid || '';
  const storeOwnerUid = data.storeOwnerUid || data.storeId || data.dealerUid || '';
  const isPremiumDealer = Boolean(data.isPremiumDealer || data.isPremium || data.premium);
  return {
    id: snapshot.id,
    ...data,
    storeId,
    storeOwnerUid,
    isPremiumDealer,
    status: String(data.status || 'active').toLowerCase(),
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || new Date().toISOString()
  };
}

function mapRemoteRequest(snapshot) {
  const data = snapshot.data() || {};
  const current = data.currentDevice || {};
  const target = data.targetDevice || {};
  const dealerUid = data.dealerUid || data.storeOwnerUid || data.storeId || '';
  const topupNum = typeof data.topupAmount === 'number' ? data.topupAmount : (parseFloat(String(data.topupAmount || '').replace(/[^0-9.]/g, '')) || 0);
  const tradeInNum = typeof data.offeredPrice === 'number' ? data.offeredPrice : (parseFloat(String(data.offeredPrice || '').replace(/[^0-9.]/g, '')) || 0);

  // Derive stable 6-digit SafeSwap Passcode if missing
  const derivedSafeCode = data.safeSwapCode || data.passcode || ('NS-' + (snapshot.id ? snapshot.id.replace(/\D/g, '').slice(-6) : Math.floor(100000 + Math.random() * 900000)));

  return {
    id: snapshot.id,
    firestoreId: snapshot.id,
    safeSwapCode: derivedSafeCode,
    hubBooking: data.hubBooking || null,
    triageResults: data.triageResults || null,
    certificateId: data.certificateId || null,
    customerUid: data.customerUid || '',
    dealerUid,
    storeId: dealerUid,
    storeName: data.storeName || '',
    hubAddress: data.hubAddress || data.storeAddress || data.location || 'Otigba Street, Computer Village, Ikeja, Lagos',
    customerName: data.customerName || 'Swapper',
    customerEmail: data.customerEmail || '',
    customerPhone: data.customerPhone || '',
    targetListingId: target.listingId || data.targetListingId || '',
    targetPhoneId: target.listingId || data.targetListingId || '',
    model: current.model || data.model || '',
    brand: current.brand || data.brand || '',
    storageCapacity: current.storage || current.storageCapacity || data.storageCapacity || '',
    imeiNumber: current.imeiNumber || '',
    currentPhone: current.model || data.currentPhone || data.swapperPhoneModel || 'Smartphone',
    currentCondition: current.condition || data.currentCondition || data.swapperPhoneCondition || 'Inspection pending',
    swapperPhoneModel: current.model || data.currentPhone || 'Smartphone',
    swapperPhoneStorage: current.storage || current.storageCapacity || '',
    swapperPhoneCondition: current.condition || 'Inspection pending',
    swapperBattery: current.battery || (current.batteryHealth ? `${current.batteryHealth}%` : (data.swapperBattery || '')),
    conditionTriage: current.conditionTriage || {},
    deviceMedia: data.deviceMedia || [],
    targetPhone: target.model || data.targetPhone || data.targetPhoneModel || 'Target phone',
    targetModel: target.model || '',
    targetStorage: target.storage || target.storageCapacity || data.targetStorage || '',
    targetPhoneModel: target.model || 'Target phone',
    targetPhoneImage: target.image || '',
    targetBrand: target.brand || '',
    preferredColor: target.color || '',
    topupAmount: topupNum,
    topupOffered: topupNum > 0 ? ('₦' + topupNum.toLocaleString()) : (typeof data.topupOffered === 'string' && data.topupOffered ? data.topupOffered : '₦0'),
    tradeInCredit: tradeInNum > 0 ? ('₦' + tradeInNum.toLocaleString()) : (typeof data.tradeInCredit === 'string' && data.tradeInCredit ? data.tradeInCredit : '₦0'),
    location: data.location || data.storeLocation || 'Computer Village Hub',
    notes: data.message || data.notes || '',
    counterOffer: data.counterOffer || null,
    counterMessage: data.counterMessage || '',
    paymentStatus: data.paymentStatus || (topupNum > 0 ? 'pending_escrow' : 'not_required'),
    paymentReference: data.paymentReference || null,
    paymentAmount: typeof data.paymentAmount === 'number' ? data.paymentAmount : (topupNum > 0 ? topupNum : 0),
    paymentChannel: data.paymentChannel || 'paystack',
    paidAt: data.paidAt?.toDate ? data.paidAt.toDate().toISOString() : data.paidAt || null,
    status: normalizeSwapStatus(data.status),
    createdAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : data.createdAt || new Date().toISOString()
  };
}

// Default marketplace inventory array for Nigerian Smartphone Swappers
const DEFAULT_LISTINGS = [
  {
    id: 'listing_ns_15promax_256',
    brand: 'Apple',
    model: 'iPhone 15 Pro Max',
    storage: '256GB',
    ram: '8GB',
    color: 'Black',
    condition: 'Clean UK Used',
    conditionGrade: 'Grade B • Good',
    battery: '90%',
    batteryHealth: 90,
    marketValue: 485000,
    cashOutrightPrice: 485000,
    quantityInStock: 2,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'iPhone 12 Pro & above',
    acceptedTradeIn: 'iPhone 12 Pro & above',
    inclusions: ['Original Box', 'Type-C Braided Cable', 'Screen Protector'],
    boxIncludes: 'Original Box, Type-C Braided Cable, Screen Protector',
    warranty: '30-Day Warranty',
    storeWarranty: '30-Day Warranty',
    screen: '6.7" Super Retina XDR OLED (120Hz ProMotion)',
    chipset: 'Apple A17 Pro (3nm)',
    camera: '48MP Triple Camera (5x Optical Telephoto)',
    sim: 'Nano-SIM + eSIM',
    description: 'Clean UK Used iPhone 15 Pro Max (256GB, Black). Grade B • Good condition, 90% battery health. True Tone and Face ID active. Checked & certified by hub technicians.',
    location: 'Ikeja, Lagos',
    hubAddress: 'Otigba Street, Computer Village, Ikeja, Lagos',
    whatsappNumber: '2348023456789',
    storeId: 'store_ozzie_gadget',
    storeName: 'Ozzie Gadget',
    storeVerified: true,
    tags: ['Verified Dealer', 'Recently Listed', 'Grade B • Good'],
    image: 'assets/iPhone 15 Pro Max (256GB).jpg',
    heroImage: 'assets/iPhone 15 Pro Max (256GB).jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'listing_ns_14_128',
    brand: 'Apple',
    model: 'iPhone 14',
    storage: '128GB',
    ram: '6GB',
    color: 'Purple',
    condition: 'Clean UK Used',
    conditionGrade: 'Grade A • Pristine',
    battery: '95%',
    batteryHealth: 95,
    marketValue: 520000,
    cashOutrightPrice: 520000,
    quantityInStock: 2,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'iPhone 11 & above',
    acceptedTradeIn: 'iPhone 11 & above',
    inclusions: ['Charging Cable', 'Clear Case'],
    boxIncludes: 'Charging Cable, Clear Case',
    warranty: '30-Day Warranty',
    storeWarranty: '30-Day Warranty',
    screen: '6.1" Super Retina XDR OLED',
    chipset: 'Apple A15 Bionic',
    camera: '12MP Dual Camera System',
    sim: 'Physical SIM + eSIM',
    description: 'UK Used iPhone 14 (128GB, Purple). Grade A • Pristine with 95% battery health. Factory unlocked, clean IMEI, all features active.',
    location: 'Ikeja, Lagos',
    hubAddress: 'Pepple Street, Computer Village, Ikeja, Lagos',
    whatsappNumber: '2348021122334',
    storeId: 'store_israel_gadgets',
    storeName: 'Israel iyanuoluwa',
    storeVerified: true,
    tags: ['Verified Dealer', 'Best Value', 'Grade A • Pristine'],
    image: 'assets/iPhone 14 Pro (128GB).jpg',
    heroImage: 'assets/iPhone 14 Pro (128GB).jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'listing_ns_13_128',
    brand: 'Apple',
    model: 'iPhone 13',
    storage: '128GB',
    ram: '4GB',
    color: 'Blue',
    condition: 'Clean UK Used',
    conditionGrade: 'Grade B • Good',
    battery: '92%',
    batteryHealth: 92,
    marketValue: 420000,
    cashOutrightPrice: 420000,
    quantityInStock: 3,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'iPhone XR / XS / 11 & above',
    acceptedTradeIn: 'iPhone XR / XS / 11 & above',
    inclusions: ['Fast Charging Cable'],
    boxIncludes: 'Fast Charging Cable',
    warranty: '30-Day Warranty',
    storeWarranty: '30-Day Warranty',
    screen: '6.1" Super Retina XDR OLED',
    chipset: 'Apple A15 Bionic',
    camera: '12MP Dual Diagonal Camera (Cinematic Mode)',
    sim: 'Nano-SIM + eSIM',
    description: 'Clean UK Used iPhone 13 (128GB, Blue). Battery health 92%, True Tone active, clean IMEI. Verified partner store warranty.',
    location: 'Lagos Island',
    hubAddress: 'Marina Hub, Lagos Island, Lagos',
    whatsappNumber: '2348055667788',
    storeId: 'store_tech_hub_island',
    storeName: 'Tech Hub',
    storeVerified: true,
    tags: ['Verified Dealer', 'Budget Upgrade', 'Grade B • Good'],
    image: 'assets/iPhone 13 (128GB).jpg',
    heroImage: 'assets/iPhone 13 (128GB).jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'listing_ns_s24_256',
    brand: 'Samsung',
    model: 'Galaxy S24',
    storage: '256GB',
    ram: '8GB',
    color: 'Gray',
    condition: 'Open Box / Like New',
    conditionGrade: 'Grade A • Excellent',
    battery: '96%',
    batteryHealth: 96,
    marketValue: 600000,
    cashOutrightPrice: 600000,
    quantityInStock: 2,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'Galaxy S21 / iPhone 12 & above',
    acceptedTradeIn: 'Galaxy S21 / iPhone 12 & above',
    inclusions: ['Original Box', 'Type-C Cable', 'Warranty Card'],
    boxIncludes: 'Original Box, Type-C Cable, Warranty Card',
    warranty: '30-Day Warranty',
    storeWarranty: '30-Day Warranty',
    screen: '6.2" Dynamic AMOLED 2X (120Hz)',
    chipset: 'Exynos 2400 / Snapdragon 8 Gen 3',
    camera: '50MP Triple Camera System',
    sim: 'Dual Nano-SIM + eSIM',
    description: 'Like New Galaxy S24 in Gray (256GB). Grade A • Excellent, 96% battery. Galaxy AI features enabled and certified by verified hub technician.',
    location: 'Ikeja, Lagos',
    hubAddress: 'Medical Road, Computer Village, Ikeja, Lagos',
    whatsappNumber: '2348039876543',
    storeId: 'store_naija_phones',
    storeName: 'Naija Phones',
    storeVerified: true,
    tags: ['Verified Dealer', 'Galaxy AI', 'Grade A • Excellent'],
    image: 'assets/Samsung Galaxy S24 Ultra (256GB).jpg',
    heroImage: 'assets/Samsung Galaxy S24 Ultra (256GB).jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'listing_ns_s24ultra_256',
    brand: 'Samsung',
    model: 'Galaxy S24 Ultra',
    storage: '256GB',
    ram: '12GB',
    color: 'Titanium Gray',
    condition: 'Open Box / Like New',
    conditionGrade: 'Grade A • Pristine',
    battery: '100%',
    batteryHealth: 100,
    marketValue: 1280000,
    cashOutrightPrice: 1280000,
    quantityInStock: 1,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'Galaxy S22 / iPhone 13 & above',
    acceptedTradeIn: 'Galaxy S22 / iPhone 13 & above',
    inclusions: ['Original Box', 'S-Pen Stylus', 'Fast Charging Cable'],
    boxIncludes: 'Original Box, S-Pen Stylus, Fast Charging Cable',
    warranty: '60-Day Warranty',
    storeWarranty: '60-Day Warranty',
    screen: '6.8" Dynamic AMOLED 2X (120Hz, 2600 nits)',
    chipset: 'Snapdragon 8 Gen 3 for Galaxy',
    camera: '200MP Quad Camera (100x Space Zoom)',
    sim: 'Dual Nano-SIM + eSIM',
    description: 'Open Box Galaxy S24 Ultra in Titanium Gray. Flawless titanium frame, battery at 100%. Galaxy AI enabled and factory unlocked. Complete with S-Pen.',
    location: 'Banex Plaza, Wuse 2, Abuja',
    hubAddress: 'Suite B12, Banex Plaza, Aminu Kano Crescent, Wuse 2, Abuja',
    whatsappNumber: '2348039876543',
    storeId: 'store_banex_gadgets',
    storeName: 'Banex Apex Gadgets',
    storeVerified: true,
    tags: ['Verified Dealer', 'Flagship AI', 'Grade A • Pristine'],
    image: 'assets/Samsung Galaxy S24 Ultra (256GB).jpg',
    heroImage: 'assets/Samsung Galaxy S24 Ultra (256GB).jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'listing_ns_15pro_128',
    brand: 'Apple',
    model: 'iPhone 15 Pro',
    storage: '128GB',
    ram: '8GB',
    color: 'Black Titanium',
    condition: 'Brand New Sealed',
    conditionGrade: 'Brand New (0 Cycle)',
    battery: '100%',
    batteryHealth: 100,
    marketValue: 1020000,
    cashOutrightPrice: 1020000,
    quantityInStock: 1,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'iPhone 13 Pro / 14 & above',
    acceptedTradeIn: 'iPhone 13 Pro / 14 & above',
    inclusions: ['Original Apple Box', 'USB-C Cable', 'Documentation'],
    boxIncludes: 'Original Apple Box, USB-C Cable, Documentation',
    warranty: '1 Year Apple Warranty',
    storeWarranty: '1 Year Apple Warranty',
    screen: '6.1" Super Retina XDR OLED (120Hz ProMotion)',
    chipset: 'Apple A17 Pro (3nm)',
    camera: '48MP Triple Camera System',
    sim: 'Physical SIM + eSIM',
    description: 'Brand New Factory Sealed iPhone 15 Pro in Black Titanium. Active 1-year Apple international warranty. Eligible for high-tier phone swap.',
    location: 'Computer Village, Ikeja, Lagos',
    hubAddress: 'Medical Road, Computer Village, Ikeja, Lagos',
    whatsappNumber: '2348088990011',
    storeId: 'store_medical_rd',
    storeName: 'Crown Smartphone Hub',
    storeVerified: true,
    tags: ['Brand New Sealed', 'Verified Dealer', 'Apple Warranty'],
    image: 'assets/iPhone 15 Pro.jpg',
    heroImage: 'assets/iPhone 15 Pro.jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: 'listing_ns_12pro_128',
    brand: 'Apple',
    model: 'iPhone 12 Pro',
    storage: '128GB',
    ram: '6GB',
    color: 'Pacific Blue',
    condition: 'Clean UK Used',
    conditionGrade: 'Grade A',
    battery: '87%',
    batteryHealth: 87,
    marketValue: 410000,
    cashOutrightPrice: 410000,
    quantityInStock: 2,
    isSwapAllowed: true,
    minAcceptableTradeInTier: 'iPhone X / XR / 11 & above',
    acceptedTradeIn: 'iPhone X / XR / 11 & above',
    inclusions: ['Charging Cable'],
    boxIncludes: 'Charging Cable',
    warranty: '30-Day Warranty',
    storeWarranty: '30-Day Warranty',
    screen: '6.1" Super Retina XDR OLED',
    chipset: 'Apple A14 Bionic',
    camera: '12MP Triple Camera with LiDAR Scanner',
    sim: 'Nano-SIM + eSIM',
    description: 'Affordable flagship iPhone 12 Pro Pacific Blue. Triple camera with LiDAR sensor, Face ID tested and fully functioning. Accepts trade-ins.',
    location: 'Banex Plaza, Wuse 2, Abuja',
    hubAddress: 'Old Banex, Suite C4, Wuse 2, Abuja',
    whatsappNumber: '2348099887766',
    storeId: 'store_abuja_prime',
    storeName: 'Capital Tech Hub',
    storeVerified: true,
    tags: ['Verified Dealer', 'Affordable Pro', 'Grade A'],
    image: 'assets/iPhone 12 Pro.jpg',
    heroImage: 'assets/iPhone 12 Pro.jpg',
    status: 'active',
    createdAt: new Date().toISOString()
  }
];

// Standardized Brand and Model Hierarchy for Nigerian Smartphone Marketplace (imported from device-specs.js)
export const BRANDS_AND_MODELS = IMPORTED_BRANDS_AND_MODELS;

// Baseline clean trade-in valuation matrix for Nigerian marketplace in NGN (Computer Village / Banex Index)
export const TRADE_IN_BASELINES = {
  // Apple iPhones
  'iphone 16 pro max': 1950000,
  'iphone 16 pro': 1650000,
  'iphone 16 plus': 1300000,
  'iphone 16': 1150000,
  'iphone 15 pro max': 1450000,
  'iphone 15 pro': 1200000,
  'iphone 15 plus': 950000,
  'iphone 15': 850000,
  'iphone 14 pro max': 1050000,
  'iphone 14 pro': 900000,
  'iphone 14 plus': 680000,
  'iphone 14': 620000,
  'iphone 13 pro max': 800000,
  'iphone 13 pro': 680000,
  'iphone 13': 520000,
  'iphone 13 mini': 420000,
  'iphone 12 pro max': 560000,
  'iphone 12 pro': 470000,
  'iphone 12': 380000,
  'iphone 12 mini': 300000,
  'iphone 11 pro max': 400000,
  'iphone 11 pro': 340000,
  'iphone 11': 280000,
  'iphone xs max': 230000,
  'iphone xs': 190000,
  'iphone xr': 180000,
  'iphone x': 150000,
  'iphone se (3rd gen)': 200000,
  'iphone se (2nd gen)': 140000,
  'iphone 8 plus': 125000,
  'iphone 8': 95000,

  // Samsung Galaxy
  'galaxy s24 ultra': 1400000,
  'galaxy s24+': 1050000,
  'galaxy s24 plus': 1050000,
  'galaxy s24': 880000,
  'galaxy s24 fe': 680000,
  'galaxy s23 ultra': 950000,
  'galaxy s23+': 720000,
  'galaxy s23 plus': 720000,
  'galaxy s23': 580000,
  'galaxy s23 fe': 450000,
  'galaxy s22 ultra': 680000,
  'galaxy s22+': 500000,
  'galaxy s22 plus': 500000,
  'galaxy s22': 420000,
  'galaxy s21 ultra': 480000,
  'galaxy s21+': 370000,
  'galaxy s21 plus': 370000,
  'galaxy s21': 310000,
  'galaxy s21 fe': 280000,
  'galaxy s20 ultra': 330000,
  'galaxy s20+': 260000,
  'galaxy s20 plus': 260000,
  'galaxy s20': 220000,
  'galaxy s20 fe': 190000,
  'galaxy note 20 ultra': 380000,
  'galaxy note 20': 260000,
  'galaxy note 10+': 220000,
  'galaxy note 10 plus': 220000,
  'galaxy z fold 6': 1500000,
  'galaxy z fold 5': 1100000,
  'galaxy z fold 4': 800000,
  'galaxy z flip 6': 950000,
  'galaxy z flip 5': 650000,
  'galaxy z flip 4': 450000,
  'galaxy a55 5g': 420000,
  'galaxy a55': 420000,
  'galaxy a54 5g': 330000,
  'galaxy a54': 330000,
  'galaxy a35 5g': 310000,
  'galaxy a35': 310000,
  'galaxy a34 5g': 250000,
  'galaxy a34': 250000,
  'galaxy a25 5g': 220000,
  'galaxy a25': 220000,
  'galaxy a15': 160000,

  // Google Pixel
  'pixel 9 pro xl': 1350000,
  'pixel 9 pro': 1150000,
  'pixel 9': 850000,
  'pixel 8 pro': 750000,
  'pixel 8': 540000,
  'pixel 8a': 420000,
  'pixel 7 pro': 460000,
  'pixel 7': 340000,
  'pixel 7a': 290000,
  'pixel 6 pro': 310000,
  'pixel 6': 240000,
  'pixel 6a': 210000,

  // Tecno
  'camon 30 premier 5g': 430000,
  'camon 30 premier': 430000,
  'camon 30 pro 5g': 350000,
  'camon 30 pro': 350000,
  'camon 30 5g': 280000,
  'camon 30': 230000,
  'camon 20 premier 5g': 300000,
  'camon 20 premier': 300000,
  'camon 20 pro 5g': 230000,
  'camon 20 pro': 180000,
  'phantom v fold': 750000,
  'phantom v flip': 480000,
  'phantom x2 pro': 380000,
  'phantom x2': 320000,
  'spark 20 pro+': 210000,
  'spark 20 pro plus': 210000,
  'spark 20 pro': 175000,
  'spark 20': 140000,
  'spark 10 pro': 125000,
  'pova 6 pro 5g': 270000,
  'pova 6 pro': 270000,
  'pova 5 pro 5g': 200000,
  'pova 5 pro': 200000,

  // Infinix
  'zero 30 5g': 330000,
  'zero 30': 330000,
  'zero ultra': 290000,
  'zero 20': 210000,
  'note 40 pro+ 5g': 360000,
  'note 40 pro+': 360000,
  'note 40 pro 5g': 320000,
  'note 40 pro': 290000,
  'note 40': 220000,
  'note 30 pro': 210000,
  'note 30': 170000,
  'hot 40 pro': 180000,
  'hot 40': 145000,
  'hot 30': 125000,
  'gt 20 pro 5g': 360000,
  'gt 20 pro': 360000,
  'gt 10 pro': 260000,

  // Xiaomi & Redmi
  'xiaomi 14 ultra': 1250000,
  'xiaomi 14': 800000,
  'xiaomi 13 pro': 550000,
  'xiaomi 13': 430000,
  'redmi note 13 pro+ 5g': 390000,
  'redmi note 13 pro+': 390000,
  'redmi note 13 pro 5g': 320000,
  'redmi note 13 pro': 280000,
  'redmi note 13': 220000,
  'redmi note 12 pro+ 5g': 280000,
  'redmi note 12 pro': 230000,
  'redmi 13c': 135000,
  'redmi 12': 120000,
  'poco f6 pro': 520000,
  'poco f5': 350000,
  'poco x6 pro': 370000,

  // OnePlus
  'oneplus 12': 920000,
  'oneplus 12r': 640000,
  'oneplus 11': 550000,
  'oneplus 10 pro': 380000,
  'oneplus nord 3 5g': 340000
};

// Condition multiplier factors
export const CONDITION_MULTIPLIERS = {
  'Brand New Sealed': 1.25,
  'Brand New': 1.25,
  'Open Box': 1.10,
  'Flawless (Like New)': 1.10,
  'Grade A - Pristine': 1.0,
  'Grade A': 1.0,
  'Pristine': 1.0,
  'Excellent': 0.96,
  'Very Good': 0.90,
  'Grade B - Good': 0.88,
  'Grade B': 0.88,
  'Good': 0.88,
  'Grade C - Fair': 0.75,
  'Grade C': 0.75,
  'Fair': 0.75,
  'Damaged': 0.50
};

// Storage multiplier factors (reference baseline is 128GB)
export const STORAGE_MULTIPLIERS = {
  '32GB': 0.78,
  '64GB': 0.88,
  '128GB': 1.0,
  '256GB': 1.12,
  '512GB': 1.25,
  '1TB': 1.38,
  '2TB': 1.50
};

// Carrier lock multiplier factors
export const CARRIER_MULTIPLIERS = {
  'Factory Unlocked': 1.00,
  'Chip / JV Unlocked': 0.78,
  'Chip / JV / Gevey Unlocked (R-SIM)': 0.78,
  'Network Locked': 0.65
};

export function normalizeModelForLookup(brand = '', model = '') {
  let b = String(brand || '').toLowerCase().trim();
  let m = String(model || '').toLowerCase().trim();
  m = m.replace(/\(.*?\)/g, '').trim();
  if (b && m.startsWith(b + ' ')) {
    m = m.slice(b.length + 1).trim();
  }
  m = m.replace(/\b5g\b/g, '').replace(/\b4g\b/g, '').trim();
  return m.replace(/\s+/g, ' ');
}

export function findTradeInBaseline(brand = '', model = '') {
  const norm = normalizeModelForLookup(brand, model);
  const raw = String(model || '').toLowerCase().trim();
  const bLower = String(brand || '').toLowerCase();

  if (TRADE_IN_BASELINES[norm]) return { basePrice: TRADE_IN_BASELINES[norm], matchedKey: norm };
  if (TRADE_IN_BASELINES[raw]) return { basePrice: TRADE_IN_BASELINES[raw], matchedKey: raw };

  // Sort keys by descending string length so specific multi-word models match first
  const sortedKeys = Object.keys(TRADE_IN_BASELINES).sort((a, b) => b.length - a.length);

  for (const k of sortedKeys) {
    if (norm === k || norm.startsWith(k + ' ') || norm.includes(' ' + k + ' ') || norm.endsWith(' ' + k) || raw.includes(k)) {
      return { basePrice: TRADE_IN_BASELINES[k], matchedKey: k };
    }
  }

  const sub = sortedKeys.find(k => norm.includes(k) || k.includes(norm));
  if (sub) return { basePrice: TRADE_IN_BASELINES[sub], matchedKey: sub };

  // Brand tier inference fallbacks
  if (bLower.includes('apple') || norm.includes('iphone')) {
    if (norm.includes('16')) return { basePrice: norm.includes('max') ? 1950000 : (norm.includes('pro') ? 1650000 : 1150000), matchedKey: 'iphone 16 series' };
    if (norm.includes('15')) return { basePrice: norm.includes('max') ? 1450000 : (norm.includes('pro') ? 1200000 : 850000), matchedKey: 'iphone 15 series' };
    if (norm.includes('14')) return { basePrice: norm.includes('pro') ? 900000 : 620000, matchedKey: 'iphone 14 series' };
    if (norm.includes('13')) return { basePrice: norm.includes('pro') ? 680000 : 520000, matchedKey: 'iphone 13 series' };
    if (norm.includes('12')) return { basePrice: norm.includes('pro') ? 470000 : 380000, matchedKey: 'iphone 12 series' };
    if (norm.includes('11')) return { basePrice: norm.includes('pro') ? 340000 : 280000, matchedKey: 'iphone 11 series' };
    return { basePrice: 200000, matchedKey: 'apple older' };
  }

  if (bLower.includes('samsung') || norm.includes('galaxy')) {
    if (norm.includes('s24')) return { basePrice: norm.includes('ultra') ? 1400000 : 880000, matchedKey: 'galaxy s24 series' };
    if (norm.includes('s23')) return { basePrice: norm.includes('ultra') ? 950000 : 580000, matchedKey: 'galaxy s23 series' };
    if (norm.includes('s22')) return { basePrice: norm.includes('ultra') ? 680000 : 420000, matchedKey: 'galaxy s22 series' };
    if (norm.includes('fold')) return { basePrice: 900000, matchedKey: 'galaxy fold' };
    if (norm.includes('flip')) return { basePrice: 550000, matchedKey: 'galaxy flip' };
    if (norm.includes('a5')) return { basePrice: 380000, matchedKey: 'galaxy a5x' };
    return { basePrice: 280000, matchedKey: 'samsung general' };
  }

  if (bLower.includes('pixel') || norm.includes('pixel')) {
    if (norm.includes('9')) return { basePrice: norm.includes('pro') ? 1200000 : 850000, matchedKey: 'pixel 9 series' };
    if (norm.includes('8')) return { basePrice: norm.includes('pro') ? 750000 : 540000, matchedKey: 'pixel 8 series' };
    return { basePrice: 350000, matchedKey: 'pixel general' };
  }

  return { basePrice: 250000, matchedKey: 'general smartphone' };
}

function isTestListing(item) {
  if (!item) return true;
  const id = String(item.id || '');
  const testIds = ['phone_101', 'phone_102', 'phone_103', 'phone_104', 'phone_105', 'phone_106',
                   '1To9pQ5sPNDjXSzR9V0W', 'iNEyHXMdonH5FoqPZqVY', 'wvsvo88NH4Y20lVaGd7m', 'l9lrdRtCiIWuuHhRXBBI'];
  return testIds.includes(id);
}

function initDatabase() {
  if (typeof localStorage !== 'undefined') {
    // Purge legacy mock listings and simulated inquiries
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS) || '[]');
      if (Array.isArray(stored)) {
        const cleaned = stored.filter(item => !isTestListing(item));
        localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(cleaned));
      }
      const actStored = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG) || '[]');
      if (Array.isArray(actStored)) {
        const cleanActs = actStored.filter(l => l && !String(l.id || '').includes('swap_inquiry') && !String(l.id || '').includes('inspection'));
        if (cleanActs.length !== actStored.length) {
          localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(cleanActs));
        }
      }
    } catch (_) {}

    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!initialized) {
      localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(DEFAULT_LISTINGS));
      if (!localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) {
        localStorage.setItem(STORAGE_KEYS.SWAP_REQUESTS, JSON.stringify([]));
      }
      if (!localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG)) {
        localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify([]));
      }
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, 'true');
    }
  }
}

if (typeof window !== 'undefined') {
  initDatabase();
}

export const NaijaSwapData = {
  // --- MARKETPLACE LISTINGS ---
  async getListingsRemote(filters = {}) {
    try {
      const snapshot = await getDocs(query(
        collection(db, 'listings'),
        where('status', 'in', ['active', 'Active']),
        orderBy('createdAt', 'desc'),
        limit(100)
      ));
      const remoteListings = snapshot.docs.map(mapRemoteListing).filter(item => !isTestListing(item));
      if (remoteListings && remoteListings.length > 0) {
        localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(remoteListings));
        return this.filterListings(remoteListings, filters);
      }
      return this.getListings(filters);
    } catch (e) {
      console.warn('[NaijaSwapData] getListingsRemote error:', e);
      return this.getListings(filters);
    }
  },

  filterListings(items, filters = {}) {
    const { brand, storage, condition, location, query: searchQuery } = filters;
    return items.filter(item => {
      if (isTestListing(item)) return false;
      const itemBrand = String(item.brand || '').toLowerCase();
      const itemModel = String(item.model || '').toLowerCase();
      if (String(item.status || '').toLowerCase() !== 'active') return false;
      if (brand && brand !== 'All') {
        const normalizedBrand = brand.toLowerCase();
        if (normalizedBrand === 'iphone' || normalizedBrand === 'apple') {
          if (!itemBrand.includes('apple') && !itemModel.includes('iphone')) return false;
        } else if (normalizedBrand === 'samsung') {
          if (!itemBrand.includes('samsung') && !itemModel.includes('galaxy')) return false;
        } else {
          if (!itemBrand.includes(normalizedBrand) && !itemModel.includes(normalizedBrand)) return false;
        }
      }
      if (storage && storage !== 'All' && !String(item.storage || '').toLowerCase().includes(storage.toLowerCase())) return false;
      if (condition && condition !== 'All' && !String(item.condition || '').toLowerCase().includes(condition.toLowerCase())) return false;
      if (location && location !== 'All' && !String(item.location || '').toLowerCase().includes(location.toLowerCase())) return false;
      if (searchQuery && ![item.model, item.brand, item.location, item.storage, item.color]
        .some(value => String(value || '').toLowerCase().includes(searchQuery.toLowerCase().trim()))) return false;
      return true;
    });
  },

  getListings(filters = {}) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = [];
    }
    // Clean legacy test listings
    items = items.filter(item => !isTestListing(item));
    if (!items || items.length === 0) {
      items = [...DEFAULT_LISTINGS];
    }
    return this.filterListings(items, filters);
  },

  getListingById(id) {
    if (!id) return null;
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = [];
    }
    const target = items.find(x => String(x.id) === String(id) || String(x.firestoreId) === String(id));
    if (target) return target;
    return DEFAULT_LISTINGS.find(x => String(x.id) === String(id) || String(x.firestoreId) === String(id)) || null;
  },

  async getListingByIdRemote(id) {
    if (!id) return null;
    try {
      const snap = await getDoc(doc(db, 'listings', String(id)));
      if (snap.exists()) {
        const remoteItem = mapRemoteListing(snap);
        // Cache locally
        let items = [];
        try {
          items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
        } catch { items = []; }
        const idx = items.findIndex(x => String(x.id) === String(id) || String(x.firestoreId) === String(id));
        if (idx >= 0) {
          items[idx] = { ...items[idx], ...remoteItem };
        } else {
          items.unshift(remoteItem);
        }
        localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));
        return remoteItem;
      }
    } catch (err) {
      console.warn('[NaijaSwapData] getListingByIdRemote error:', err);
    }
    return this.getListingById(id);
  },

  updateListing(listingId, storeId, updates = {}) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = [];
    }
    const idx = items.findIndex(x => String(x.id) === String(listingId) || String(x.firestoreId) === String(listingId));
    if (idx >= 0) {
      items[idx] = { ...items[idx], ...updates, updatedAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));
      return items[idx];
    }
    return null;
  },

  // --- DYNAMIC AI-ALIGNED TOP-UP CALCULATION ENGINE ---
  calculateTopUp(targetListingId, swapperPhoneData = {}) {
    const target = targetListingId ? this.getListingById(targetListingId) : null;

    const { 
      brand = 'Apple', 
      model = 'iPhone 13', 
      storage = '128GB', 
      storageCapacity = storage,
      condition = 'Excellent', 
      conditionGrade = condition,
      customValue,
      batteryHealth = 90,
      carrierLock = 'Factory Unlocked',
      conditionTriage = {}
    } = swapperPhoneData;

    const effectiveStorage = String(storageCapacity || storage || '128GB').toUpperCase();
    const baselineInfo = findTradeInBaseline(brand, model);
    let baseCredit = customValue && Number(customValue) > 0 ? Number(customValue) : baselineInfo.basePrice;

    // 1. Storage Multiplier
    let storFactor = 1.0;
    for (const [stKey, factor] of Object.entries(STORAGE_MULTIPLIERS)) {
      if (effectiveStorage.includes(stKey)) {
        storFactor = factor;
        break;
      }
    }

    // 2. Condition Factor
    const condFactor = CONDITION_MULTIPLIERS[conditionGrade] || CONDITION_MULTIPLIERS[condition] || 0.90;

    // 3. Carrier Lock Factor
    let lockFactor = 1.0;
    const lockStr = String(carrierLock || '').toLowerCase();
    if (lockStr.includes('chip') || lockStr.includes('jv') || lockStr.includes('gevey') || lockStr.includes('r-sim')) {
      lockFactor = CARRIER_MULTIPLIERS['Chip / JV Unlocked'];
    } else if (lockStr.includes('network locked') || (lockStr.includes('locked') && !lockStr.includes('unlocked'))) {
      lockFactor = CARRIER_MULTIPLIERS['Network Locked'];
    }

    let userValuation = Math.round(baseCredit * storFactor * condFactor * lockFactor);
    const deductions = [];
    
    // Battery health deduction
    const batVal = parseInt(String(batteryHealth).replace(/\D/g, ''), 10) || 90;
    if (batVal < 80) {
      const batDeduction = 40000;
      userValuation = Math.max(30000, userValuation - batDeduction);
      deductions.push(`Battery Service Required (${batVal}%): -₦${batDeduction.toLocaleString()}`);
    } else if (batVal < 85) {
      const wearDeduction = Math.round(userValuation * 0.05);
      userValuation = Math.max(30000, userValuation - wearDeduction);
      deductions.push(`Moderate Battery Wear (${batVal}%): -₦${wearDeduction.toLocaleString()}`);
    }

    // Screen Glass or Display Damage
    if (conditionTriage.screenGlass === true || conditionTriage.powerAndScreen === false) {
      const screenDeduction = Math.round(userValuation * 0.20);
      userValuation = Math.max(30000, userValuation - screenDeduction);
      deductions.push(`Screen Glass / Display Defect: -₦${screenDeduction.toLocaleString()}`);
    }

    // Heavy Body / Housing Scratches & Dents
    if (conditionTriage.bodyAndHousing === true) {
      const bodyDeduction = Math.round(userValuation * 0.08);
      userValuation = Math.max(30000, userValuation - bodyDeduction);
      deductions.push(`Body / Housing Wear: -₦${bodyDeduction.toLocaleString()}`);
    }

    // Biometrics / FaceID / TouchID issue
    if (conditionTriage.biometrics === false || conditionTriage.hardwareFunctionality === false || conditionTriage.faceIdFault === true) {
      const bioDeduction = 35000;
      userValuation = Math.max(30000, userValuation - bioDeduction);
      deductions.push(`Biometric / Hardware Fault: -₦${bioDeduction.toLocaleString()}`);
    }

    // Round to nearest 5,000 NGN
    userValuation = Math.round(userValuation / 5000) * 5000;

    // Target Listing Valuation
    let targetVal = 0;
    if (target) {
      targetVal = Number(target.cashOutrightPrice !== undefined ? target.cashOutrightPrice : (target.marketValue !== undefined ? target.marketValue : target.price)) 
        || this.calculateMarketPrice(target.brand, target.model, target.storage, target.conditionGrade, target.deviceStatus);
    } else {
      targetVal = userValuation;
    }

    const diff = targetVal - userValuation;
    let estTopUp = 0;
    let isStraightSwapOrPayout = false;
    let cashDifference = 0;
    let topUpLabel = '';

    if (diff <= 0) {
      estTopUp = 0;
      isStraightSwapOrPayout = true;
      cashDifference = Math.abs(diff);
      topUpLabel = cashDifference > 0 
        ? `Direct Swap (₦0 Top-Up) • Customer receives ~₦${cashDifference.toLocaleString()} cash` 
        : 'Direct Swap (₦0 Top-Up)';
    } else {
      estTopUp = Math.ceil(diff / 5000) * 5000;
      topUpLabel = `+₦${estTopUp.toLocaleString()} Top-Up`;
    }

    const minRange = Math.max(0, Math.round((estTopUp * 0.94) / 5000) * 5000);
    const maxRange = Math.round((estTopUp * 1.06) / 5000) * 5000;

    return {
      isValid: true,
      targetListing: target,
      targetValue: targetVal,
      targetValueFormatted: '₦' + targetVal.toLocaleString(),
      userTradeInCredit: userValuation,
      userTradeInCreditFormatted: '₦' + userValuation.toLocaleString(),
      estTopUp,
      estTopUpFormatted: estTopUp === 0 ? '₦0 (Direct Swap)' : '+₦' + estTopUp.toLocaleString(),
      estRangeFormatted: estTopUp === 0 ? 'Direct Swap' : `₦${minRange.toLocaleString()} - ₦${maxRange.toLocaleString()}`,
      isStraightSwapOrPayout,
      cashDifference,
      topUpLabel,
      conditionApplied: condition,
      storageApplied: effectiveStorage,
      deductionsApplied: deductions,
      modelMatched: baselineInfo.matchedKey
    };
  },

  getPopularTradeInModels() {
    return [
      { group: 'Apple iPhones', models: [
        'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 15 Pro Max', 'iPhone 15 Pro',
        'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 13 Pro Max', 'iPhone 13',
        'iPhone 12 Pro Max', 'iPhone 12', 'iPhone 11 Pro Max', 'iPhone 11'
      ]},
      { group: 'Samsung Galaxy', models: [
        'Galaxy S24 Ultra', 'Galaxy S24', 'Galaxy S23 Ultra', 'Galaxy S23',
        'Galaxy S22 Ultra', 'Galaxy Z Fold 5', 'Galaxy Z Flip 5'
      ]},
      { group: 'Google Pixel', models: [
        'Pixel 9 Pro XL', 'Pixel 9', 'Pixel 8 Pro', 'Pixel 8', 'Pixel 7 Pro'
      ]}
    ];
  },

  getBrands() {
    return Object.keys(BRANDS_AND_MODELS);
  },

  getModelsForBrand(brand) {
    if (!brand) return [];
    const normalized = Object.keys(BRANDS_AND_MODELS).find(b => b.toLowerCase() === brand.toLowerCase());
    return normalized ? BRANDS_AND_MODELS[normalized] : [];
  },

  isAndroid(brand) {
    const b = String(brand || '').toLowerCase();
    return b !== 'apple' && !b.includes('iphone') && !b.includes('ios');
  },

  // Algorithmic valuation engine for marketplace listings based on specs and condition
  calculateMarketPrice(brand = 'Apple', model = 'iPhone 13', storage = '128GB', conditionGrade = 'Grade A - Pristine', deviceStatus = 'UK Used/Pre-owned', carrierLock = 'Factory Unlocked') {
    const baselineInfo = findTradeInBaseline(brand, model);
    const baseTradeIn = baselineInfo.basePrice;

    const stKey = String(storage || '128GB').toUpperCase();
    let storageFactor = 1.0;
    for (const [k, factor] of Object.entries(STORAGE_MULTIPLIERS)) {
      if (stKey.includes(k)) {
        storageFactor = factor;
        break;
      }
    }

    let statusFactor = 1.0;
    const statusStr = String(deviceStatus || '').toLowerCase();
    const gradeStr = String(conditionGrade || '').toLowerCase();

    if (statusStr.includes('brand new')) {
      statusFactor = 1.25;
    } else if (statusStr.includes('open box') || statusStr.includes('like new') || gradeStr.includes('pristine')) {
      statusFactor = 1.10;
    } else {
      if (gradeStr.includes('grade a') || gradeStr.includes('excellent')) {
        statusFactor = 1.00;
      } else if (gradeStr.includes('grade b') || gradeStr.includes('good') || gradeStr.includes('very good')) {
        statusFactor = 0.88;
      } else if (gradeStr.includes('grade c') || gradeStr.includes('fair')) {
        statusFactor = 0.75;
      }
    }

    let lockFactor = 1.0;
    const lockStr = String(carrierLock || '').toLowerCase();
    if (lockStr.includes('chip') || lockStr.includes('jv') || lockStr.includes('gevey') || lockStr.includes('r-sim')) {
      lockFactor = 0.78;
    } else if (lockStr.includes('network locked') || (lockStr.includes('locked') && !lockStr.includes('unlocked'))) {
      lockFactor = 0.65;
    }

    // Outright cash price in Nigeria is retail (~15% above wholesale trade-in baseline)
    const finalPrice = baseTradeIn * storageFactor * statusFactor * lockFactor * 1.15;
    return Math.round(finalPrice / 5000) * 5000;
  },

  // --- STORE LISTINGS MANAGEMENT ---
  getStoreListings(storeId) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = [];
    }
    items = items.filter(x => !isTestListing(x));
    if (!storeId) return items;
    return items.filter(x => x.storeId === storeId || x.storeOwnerUid === storeId || x.dealerUid === storeId);
  },

  async getStoreListingsRemote(storeId) {
    if (!storeId) return [];
    try {
      let listings = [];
      try {
        const q = query(
          collection(db, 'listings'),
          where('storeOwnerUid', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(100)
        );
        const snapshot = await getDocs(q);
        listings = snapshot.docs.map(mapRemoteListing).filter(item => !isTestListing(item));
      } catch (err) {
        try {
          const qFallback = query(
            collection(db, 'listings'),
            where('storeOwnerUid', '==', storeId),
            limit(100)
          );
          const snapFallback = await getDocs(qFallback);
          listings = snapFallback.docs.map(mapRemoteListing).filter(item => !isTestListing(item));
        } catch (_) {}
      }

      if (listings.length === 0) {
        try {
          const qStore = query(
            collection(db, 'listings'),
            where('storeId', '==', storeId),
            limit(100)
          );
          const snapStore = await getDocs(qStore);
          listings = snapStore.docs.map(mapRemoteListing).filter(item => !isTestListing(item));
        } catch (_) {}
      }

      let cached = [];
      try {
        cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
      } catch (_) {
        cached = [];
      }
      const others = cached.filter(item => item.storeId !== storeId && item.storeOwnerUid !== storeId && item.dealerUid !== storeId);
      const combined = [...listings, ...others];
      safeSetItem(STORAGE_KEYS.LISTINGS, combined);

      return listings;
    } catch (e) {
      console.warn('[NaijaSwapData] getStoreListingsRemote error:', e);
      return this.getStoreListings(storeId);
    }
  },

  addListing(storeId, storeName, phoneData) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = DEFAULT_LISTINGS;
    }

    const newId = 'phone_' + Date.now();
    const brand = String(phoneData.deviceBrand || phoneData.brand || 'Apple').trim() || 'Apple';
    const model = phoneData.deviceModel || phoneData.model || 'Smartphone';
    const storage = phoneData.storage || phoneData.storageCapacity || '128GB';
    const ram = phoneData.ram || (this.isAndroid(brand) ? '8GB' : '');
    const color = phoneData.color || 'Standard';
    const deviceStatus = phoneData.deviceStatus || phoneData.condition || 'Brand New Sealed';
    const quantityInStock = Number(phoneData.quantityInStock || phoneData.quantity) || 1;

    // Grading & Inclusions
    const conditionGrade = phoneData.conditionGrade || 'Grade A - Pristine';
    let battery = '100%';
    if (phoneData.batteryHealth !== undefined && phoneData.batteryHealth !== '') {
      battery = `${phoneData.batteryHealth}%`;
    } else if (phoneData.battery) {
      battery = String(phoneData.battery).includes('%') ? phoneData.battery : `${phoneData.battery}%`;
    }

    const inclusions = Array.isArray(phoneData.inclusions) 
      ? phoneData.inclusions 
      : (typeof phoneData.inclusions === 'string' ? phoneData.inclusions.split(', ') : ['Original Box', 'Charging Cable']);
    const storeWarranty = phoneData.storeWarranty || phoneData.warranty || '30 Days';

    // Pricing & Swaps (Automated market price calculated through phone specs and condition)
    const automatedPrice = this.calculateMarketPrice(brand, model, storage, conditionGrade, deviceStatus);
    const cashOutrightPrice = Number(phoneData.cashOutrightPrice !== undefined ? phoneData.cashOutrightPrice : (phoneData.marketValue !== undefined ? phoneData.marketValue : phoneData.price)) || automatedPrice;
    const isSwapAllowed = phoneData.isSwapAllowed !== undefined ? Boolean(phoneData.isSwapAllowed) : true;
    const minAcceptableTradeInTier = phoneData.minAcceptableTradeInTier || phoneData.minTradeInTier || 'iPhone 11 and above';

    // Unified Media Uploads (up to 8 images and videos)
    const rawMedia = Array.isArray(phoneData.mediaFiles) 
      ? phoneData.mediaFiles 
      : (Array.isArray(phoneData.allMedia) 
        ? phoneData.allMedia 
        : (phoneData.photos ? Object.values(phoneData.photos).filter(Boolean).map(url => ({ dataUrl: url, isVideo: false })) : []));
    const mediaFiles = rawMedia.slice(0, 8);

    // Hero image fallback
    const firstImg = phoneData.uploadedImage || phoneData.image || mediaFiles.find(m => !m.isVideo && m.dataUrl)?.dataUrl;
    const heroImage = firstImg || phoneData.image || (this.isAndroid(brand) ? 'assets/Samsung Galaxy S24 Ultra (256GB).jpg' : 'assets/iPhone 15 Pro.jpg');
    const backImage = mediaFiles[1]?.dataUrl || '';
    const accessoriesImage = mediaFiles[2]?.dataUrl || '';
    const damageDisclosure = mediaFiles[3]?.dataUrl || '';

    const lookup = lookupDeviceSpecs(brand, model);
    const screen = phoneData.screen || phoneData.screenType || lookup.screenType || (this.isAndroid(brand) ? 'Dynamic AMOLED Display' : 'Super Retina XDR OLED');
    const chipset = phoneData.chipset || lookup.chipset || (this.isAndroid(brand) ? 'Octa-Core Processor' : 'Apple Bionic / Pro Chip');
    const camera = phoneData.camera || lookup.rearCamera || 'Multi-Lens Camera System';

    const newListing = {
      id: newId,
      brand,
      model,
      modelVariant: phoneData.modelVariant || '',
      storage,
      storageCapacity: storage,
      ram,
      condition: deviceStatus,
      conditionGrade,
      deviceStatus,
      color,
      battery,
      batteryHealth: phoneData.batteryHealth || null,
      marketValue: cashOutrightPrice,
      cashOutrightPrice,
      price: cashOutrightPrice,
      quantityInStock,
      isSwapAllowed,
      minAcceptableTradeInTier: isSwapAllowed ? minAcceptableTradeInTier : 'Swaps not accepted',
      minTradeInTier: minAcceptableTradeInTier,
      inclusions,
      boxIncludes: inclusions.join(', '),
      warranty: storeWarranty.includes('Warranty') ? storeWarranty : `${storeWarranty} Store Warranty`,
      storeWarranty,
      warrantyTerms: phoneData.warrantyTerms || '',
      screen,
      screenType: screen,
      screenStatus: phoneData.screenStatus || 'Original OEM Screen (TrueTone Active)',
      screenOriginal: phoneData.screenOriginal || 'Original Factory Display',
      screenReplaced: phoneData.screenReplaced || 'No',
      screenReplacementDetails: phoneData.screenReplacementDetails || '',
      screenTouch: phoneData.screenTouch || 'Working',
      displayCondition: phoneData.displayCondition || 'Flawless',
      trueToneStatus: phoneData.trueToneStatus || (lookup.hasTrueTone ? 'Working' : 'Not Applicable'),
      screenDefects: phoneData.screenDefects || 'None',
      batteryOriginal: phoneData.batteryOriginal || 'Original',
      batteryReplaced: phoneData.batteryReplaced || 'No',
      batteryPerformance: phoneData.batteryPerformance || 'Normal (Peak Performance)',
      batteryNotes: phoneData.batteryNotes || '',
      biometrics: phoneData.biometrics || lookup.biometricsType || 'Working 100%',
      faceIdStatus: phoneData.faceIdStatus || (lookup.biometricsType === 'Face ID' ? 'Working' : 'Not Applicable'),
      touchIdStatus: phoneData.touchIdStatus || (lookup.biometricsType === 'Touch ID' ? 'Working' : 'Not Applicable'),
      fingerprintStatus: phoneData.fingerprintStatus || (lookup.biometricsType.includes('Fingerprint') ? 'Working' : 'Not Applicable'),
      securityNotes: phoneData.securityNotes || '',
      testFrontCamera: phoneData.testFrontCamera || 'Working',
      testRearCamera: phoneData.testRearCamera || 'Working',
      testFlash: phoneData.testFlash || 'Working',
      testLoudspeaker: phoneData.testLoudspeaker || 'Working',
      testMicrophone: phoneData.testMicrophone || 'Working',
      testEarpiece: phoneData.testEarpiece || 'Working',
      testChargingPort: phoneData.testChargingPort || 'Working',
      testButtons: phoneData.testButtons || 'Working',
      testVibration: phoneData.testVibration || 'Working',
      testWifi: phoneData.testWifi || 'Working',
      testBluetooth: phoneData.testBluetooth || 'Working',
      testMobileNetwork: phoneData.testMobileNetwork || 'Working',
      camera,
      chipset,
      sim: phoneData.sim || phoneData.simType || 'Physical Nano-SIM + eSIM',
      simType: phoneData.simType || phoneData.sim || 'Physical Nano-SIM + eSIM',
      carrierLock: phoneData.carrierLock || 'Factory Unlocked (Worldwide)',
      carrierName: phoneData.carrierName || '',
      physicalSimSupport: phoneData.physicalSimSupport || 'Yes',
      esimSupport: phoneData.esimSupport || 'Yes',
      dualSimSupport: phoneData.dualSimSupport || 'Yes',
      repairHistory: phoneData.repairHistory || 'No Known Repairs',
      partsReplaced: phoneData.partsReplaced || 'None (All Original)',
      partsAuthenticity: phoneData.partsAuthenticity || '100% Original OEM',
      repairNotes: phoneData.repairNotes || '',
      accessoriesNotes: phoneData.accessoriesNotes || '',
      hasWarranty: phoneData.hasWarranty !== false,
      physicallyInspected: Boolean(phoneData.physicallyInspected),
      inspectionNotes: phoneData.inspectionNotes || '',
      verifiedStatus: 'dealer_reported',
      description: phoneData.description || (`${conditionGrade} ${model} (${storage}, ${color}). ${deviceStatus}. Checked by certified hub technicians.`),
      location: phoneData.location || 'Ikeja, Lagos',
      hubAddress: phoneData.hubAddress || 'Computer Village Hub, Ikeja, Lagos',
      whatsappNumber: phoneData.whatsappNumber || '',
      acceptedTradeIn: isSwapAllowed ? minAcceptableTradeInTier : 'Cash Outright Only',
      storeId: storeId || 'store_prime',
      storeName: storeName || 'Computer Village Hub',
      storeVerified: true,
      tags: isSwapAllowed ? ['Recently Listed', 'Verified Store', conditionGrade] : ['Recently Listed', 'Verified Store', 'Cash Only'],
      image: heroImage,
      heroImage,
      backImage,
      accessoriesImage,
      damageDisclosure,
      mediaFiles,
      allMedia: mediaFiles,
      status: 'active',
      createdAt: new Date().toISOString()
    };

    // Safety check: ensure no heavy raw base64 data URLs are written into localStorage
    if (newListing.mediaFiles && Array.isArray(newListing.mediaFiles)) {
      newListing.mediaFiles = newListing.mediaFiles.map((m, idx) => {
        if (m?.dataUrl && m.dataUrl.startsWith('data:')) {
          const idbKey = `listing_${newId}_m_${idx}`;
          if (typeof window !== 'undefined' && window.indexedDB) {
            try {
              const req = indexedDB.open('naijaswap_media_db', 1);
              req.onsuccess = (e) => {
                const tx = e.target.result.transaction('media_store', 'readwrite');
                tx.objectStore('media_store').put(m.dataUrl, idbKey);
              };
            } catch (_) {}
          }
          return { ...m, dataUrl: `idb:${idbKey}` };
        }
        return m;
      });
    }
    if (newListing.image && newListing.image.startsWith('data:')) {
      const heroKey = `listing_${newId}_hero`;
      if (typeof window !== 'undefined' && window.indexedDB) {
        try {
          const req = indexedDB.open('naijaswap_media_db', 1);
          req.onsuccess = (e) => {
            const tx = e.target.result.transaction('media_store', 'readwrite');
            tx.objectStore('media_store').put(newListing.image, heroKey);
          };
        } catch (_) {}
      }
      newListing.image = `idb:${heroKey}`;
      newListing.heroImage = `idb:${heroKey}`;
    }

    items.unshift(newListing);
    try {
      localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));
    } catch (err) {
      if (err && (err.name === 'QuotaExceededError' || err.code === 22 || err.code === 1014)) {
        const trimmed = items.map((it, idx) => {
          if (idx > 0) {
            const { mediaFiles, backImage, accessoriesImage, damageDisclosure, ...rest } = it;
            return rest;
          }
          return it;
        });
        try {
          localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(trimmed));
        } catch (_) {}
      }
    }

    this.logActivity(storeId, {
      type: 'listing_added',
      title: 'Stock Added: ' + newListing.model,
      description: `${newListing.model} (${newListing.storage}, ${newListing.conditionGrade}) - ₦${cashOutrightPrice.toLocaleString()}`
    });

    return newListing;
  },

  deleteListing(listingId, storeId) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = DEFAULT_LISTINGS;
    }

    const target = items.find(x => x.id === listingId);
    items = items.filter(x => x.id !== listingId);
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));

    if (target) {
      this.logActivity(storeId, {
        type: 'listing_deleted',
        title: 'Listing Removed',
        description: `Removed listing: ${target.model} (${target.storage})`
      });
    }
    return true;
  },

  attachFirestoreListingId(localId, firestoreId) {
    const items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS) || '[]');
    const listing = items.find(item => item.id === localId);
    if (!listing) return;
    listing.firestoreId = firestoreId;
    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));
  },

  restockListing(listingId, addQty = 1, storeId = null) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = DEFAULT_LISTINGS;
    }

    let target = null;
    items = items.map(x => {
      if (x.id === listingId) {
        const cur = typeof x.quantityInStock === 'number' ? x.quantityInStock : 0;
        x.quantityInStock = cur + addQty;
        x.status = 'Active';
        target = x;
      }
      return x;
    });

    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));

    if (target && storeId) {
      this.logActivity(storeId, {
        type: 'inventory_restocked',
        title: 'Inventory Restocked',
        description: `Restocked ${target.model} (${target.storage}) +${addQty} unit(s)`
      });
    }
    return target;
  },

  // --- SWAP REQUESTS MANAGEMENT (CONSUMER FORM) ---
  createSwapRequest(requestData) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    const targetListing = requestData.targetListingId 
      ? this.getListingById(requestData.targetListingId) 
      : null;

    const targetBrand = requestData.targetBrand || (targetListing ? targetListing.brand : 'Apple');
    const targetModel = requestData.targetModel || (targetListing ? targetListing.model : 'iPhone 15 Pro Max');
    const targetStorage = requestData.targetStorage || (targetListing ? targetListing.storage : '256GB');
    const preferredColor = requestData.preferredColor || (targetListing ? targetListing.color : 'Natural Titanium');

    const brand = requestData.brand || requestData.swapperPhoneBrand || 'Apple';
    const model = requestData.model || requestData.swapperPhoneModel || 'Smartphone';
    const storageCapacity = requestData.storageCapacity || requestData.swapperPhoneStorage || '128GB';
    const ram = requestData.ram || '';
    const imeiNumber = requestData.imeiNumber || '';

    // Condition Triage
    const conditionTriage = requestData.conditionTriage || {
      powerAndScreen: true,
      screenGlass: false,
      bodyAndHousing: false,
      hardwareFunctionality: true,
      batteryHealth: requestData.swapperBattery ? parseInt(requestData.swapperBattery) : 90,
      carrierLock: 'Factory Unlocked'
    };

    // Media (Up to 5 images and short videos)
    const deviceMedia = (Array.isArray(requestData.deviceMedia) ? requestData.deviceMedia : []).slice(0, 5);

    // Calculate approximate trade-in value based on brand/model/storage
    const calc = targetListing 
      ? this.calculateTopUp(targetListing.id, { model, storage: storageCapacity, condition: 'Excellent' })
      : null;

    const topupOffered = requestData.topupOffered || (calc ? calc.estTopUpFormatted : '₦0');
    const tradeInCredit = requestData.tradeInCredit || (calc ? calc.userTradeInCreditFormatted : '₦0');

    const safeSwapCode = requestData.safeSwapCode || ('NS-' + Math.floor(100000 + Math.random() * 900000));

    const newRequest = {
      id: 'req_' + Date.now(),
      safeSwapCode,
      targetPhoneId: requestData.targetPhoneId || '',
      targetPhoneModel: `${targetModel} (${targetStorage})`,
      targetPhoneImage: requestData.targetPhoneImage || (targetListing ? targetListing.image : 'assets/iPhone 15 Pro.jpg'),
      targetBrand,
      targetModel,
      targetStorage,
      preferredColor,
      storeId: requestData.storeId || (targetListing ? targetListing.storeId : 'store_prime'),
      storeName: requestData.storeName || (targetListing ? targetListing.storeName : 'Computer Village Hub'),
      customerUid: requestData.customerUid || 'user_guest',
      customerName: requestData.customerName || 'Swapper',
      customerEmail: requestData.customerEmail || '',
      customerPhone: requestData.customerPhone || '',
      // Device Basics
      brand,
      model,
      storageCapacity,
      ram,
      imeiNumber,
      swapperPhoneBrand: brand,
      swapperPhoneModel: `${model} (${storageCapacity}${ram ? ', ' + ram + ' RAM' : ''})`,
      swapperPhoneStorage: storageCapacity,
      swapperPhoneCondition: (conditionTriage.screenGlass || conditionTriage.bodyAndHousing) ? 'Good / Fair' : 'Pristine / Excellent',
      swapperBattery: conditionTriage.batteryHealth ? `${conditionTriage.batteryHealth}%` : '100%',
      conditionTriage,
      deviceMedia,
      topupOffered,
      tradeInCredit,
      notes: requestData.notes || '',
      status: 'pending',
      stage: 1,
      counterOffer: null,
      counterMessage: '',
      hubBooking: null,
      triageResults: null,
      certificateId: 'CERT-' + Date.now(),
      createdAt: new Date().toISOString()
    };

    newRequest.status = normalizeSwapStatus(newRequest.status);
    requests.unshift(newRequest);
    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    this.logActivity(newRequest.storeId, {
      type: 'swap_received',
      title: 'Swap Request: ' + newRequest.targetPhoneModel,
      description: `From ${newRequest.customerName}: ${newRequest.swapperPhoneModel} for ${newRequest.targetPhoneModel}`
    });

    this.createNotification(newRequest.customerUid, {
      type: 'swap_submitted',
      title: 'Swap Request Submitted',
      message: `Your trade-in proposal for ${newRequest.targetPhoneModel} has been submitted to ${newRequest.storeName}. SafeSwap Code: ${safeSwapCode}`,
      link: 'my-swaps.html'
    });

    // Automatically register device in user's listed trade-in phones
    this.addUserDevice(newRequest.customerUid, {
      brand: newRequest.brand,
      model: newRequest.model,
      storageCapacity: newRequest.storageCapacity,
      ram: newRequest.ram,
      imeiNumber: newRequest.imeiNumber,
      conditionTriage: newRequest.conditionTriage,
      deviceMedia: newRequest.deviceMedia,
      contactPhone: newRequest.customerPhone,
      batteryHealth: newRequest.swapperBattery,
      condition: newRequest.swapperPhoneCondition
    });

    return newRequest;
  },

  getStoreSwapRequests(storeId) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }
    if (!storeId) return requests;
    return requests.filter(r => r.storeId === storeId || r.dealerUid === storeId);
  },

  async getStoreSwapRequestsRemote(storeId) {
    if (!storeId) return [];
    try {
      let requests = [];
      try {
        const snapshot = await getDocs(query(
          collection(db, 'swapRequests'),
          where('dealerUid', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(100)
        ));
        requests = snapshot.docs.map(mapRemoteRequest);
      } catch (err) {
        try {
          const snapFallback = await getDocs(query(
            collection(db, 'swapRequests'),
            where('dealerUid', '==', storeId),
            limit(100)
          ));
          requests = snapFallback.docs.map(mapRemoteRequest);
        } catch (_) {}
      }

      if (requests.length === 0) {
        try {
          const snapStore = await getDocs(query(
            collection(db, 'swapRequests'),
            where('storeId', '==', storeId),
            limit(100)
          ));
          requests = snapStore.docs.map(mapRemoteRequest);
        } catch (_) {}
      }

      let cached = [];
      try {
        cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
      } catch (_) {
        cached = [];
      }
      const others = cached.filter(r => r.dealerUid !== storeId && r.storeId !== storeId);
      const combined = [...requests, ...others];
      safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, combined);

      return requests;
    } catch (e) {
      console.warn('[NaijaSwapData] getStoreSwapRequestsRemote error:', e);
      return this.getStoreSwapRequests(storeId);
    }
  },

  getUserSwapRequests(customerUid) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }
    if (!customerUid) return requests;
    return requests.filter(r => r.customerUid === customerUid || customerUid === 'user_guest');
  },

  async getUserSwapRequestsRemote(customerUid) {
    if (!customerUid || customerUid === 'user_guest') return [];
    const snapshot = await getDocs(query(
      collection(db, 'swapRequests'),
      where('customerUid', '==', customerUid),
      orderBy('createdAt', 'desc'),
      limit(100)
    ));
    const requests = snapshot.docs.map(mapRemoteRequest);
    if (requests.length) safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);
    return requests;
  },

  async getUserNotificationsRemote(userId) {
    if (!userId || userId === 'user_guest') return [];
    const snapshot = await getDocs(query(
      collection(db, 'users', userId, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(100)
    ));
    return snapshot.docs.map(item => ({ id: item.id, ...item.data() }));
  },

  attachFirestoreRequestId(requestId, firestoreId, safeSwapCode = null) {
    if (!requestId || !firestoreId) return;
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }
    const request = requests.find(item => item.id === requestId);
    if (request) {
      request.firestoreId = firestoreId;
      if (safeSwapCode) request.safeSwapCode = safeSwapCode;
      safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);
    }
  },

  removeSwapRequest(requestId) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }
    const remaining = requests.filter(request => request.id !== requestId);
    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, remaining);
    return remaining.length !== requests.length;
  },

  getSafeSwapStage(req) {
    if (!req) return 1;
    const status = String(req.status || '').toLowerCase();
    if (status === 'completed') return 5;
    if (status === 'inspection_passed' || req.triageResults) return 4;
    if (req.hubBooking && req.hubBooking.booked) return 3;
    if (status === 'accepted' || status === 'countered') return 2;
    if (status === 'rejected' || status === 'cancelled') return 0;
    return 1;
  },

  proposeCounterOffer(requestId, counterData = {}, storeId) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    let updated = null;
    requests = requests.map(r => {
      if (r.id === requestId) {
        r.status = 'countered';
        r.counterOffer = counterData.counterOffer || r.topupOffered;
        r.counterMessage = counterData.counterMessage || '';
        r.counterReason = counterData.counterReason || 'Valuation revised based on device condition';
        r.counterAt = new Date().toISOString();
        updated = r;
      }
      return r;
    });

    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    if (updated) {
      this.logActivity(storeId || updated.storeId, {
        type: 'swap_countered',
        title: 'Counter-Offer Sent',
        description: `Sent counter-offer of ${updated.counterOffer} for ${updated.targetPhoneModel}`
      });

      this.createNotification(updated.customerUid, {
        type: 'swap_countered',
        title: 'Dealer Sent a Counter-Offer',
        message: `${updated.storeName} proposed a revised top-up of ${updated.counterOffer} (${updated.counterReason || 'Revised offer'}). Tap to review.`,
        link: 'my-swaps.html'
      });
    }
    return updated;
  },

  acceptCounterOffer(requestId, customerUid) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    let updated = null;
    requests = requests.map(r => {
      if (r.id === requestId) {
        r.status = 'accepted';
        if (r.counterOffer !== undefined && r.counterOffer !== null) {
          const parsedOffer = typeof r.counterOffer === 'number'
            ? r.counterOffer
            : (parseFloat(String(r.counterOffer).replace(/[^0-9.]/g, '')) || 0);
          r.topupAmount = parsedOffer;
          r.topupOffered = `₦${parsedOffer.toLocaleString()}`;
        }
        r.counterAcceptedAt = new Date().toISOString();
        updated = r;
      }
      return r;
    });

    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    if (updated) {
      this.logActivity(updated.storeId, {
        type: 'swap_accepted',
        title: 'Counter-Offer Accepted',
        description: `${updated.customerName} accepted the counter-offer of ${updated.topupOffered} for ${updated.targetPhoneModel}`
      });

      this.createNotification(updated.customerUid, {
        type: 'swap_accepted',
        title: 'Counter-Offer Accepted!',
        message: `Deal locked in at ${updated.topupOffered}! Book your physical hub inspection visit to finalize.`,
        link: 'my-swaps.html'
      });
    }
    return updated;
  },

  bookHubAppointment(requestId, bookingData = {}) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    let updated = null;
    requests = requests.map(r => {
      if (r.id === requestId) {
        r.hubBooking = {
          booked: true,
          hubName: bookingData.hubName || r.storeName || 'Computer Village Hub',
          hubAddress: bookingData.hubAddress || 'Otigba Street, Computer Village, Ikeja, Lagos',
          appointmentDate: bookingData.appointmentDate || new Date().toISOString().split('T')[0],
          appointmentTimeSlot: bookingData.appointmentTimeSlot || 'Morning (10:00 AM - 1:00 PM)',
          bookedAt: new Date().toISOString()
        };
        if (r.status === 'accepted' || r.status === 'pending') {
          r.status = 'accepted';
        }
        updated = r;
      }
      return r;
    });

    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    if (updated) {
      this.logActivity(updated.storeId, {
        type: 'hub_booked',
        title: 'Hub Visit Booked',
        description: `${updated.customerName} booked inspection for ${updated.hubBooking.appointmentDate} (${updated.hubBooking.appointmentTimeSlot})`
      });

      this.createNotification(updated.customerUid, {
        type: 'hub_booked',
        title: 'Hub Appointment Confirmed',
        message: `Your inspection is scheduled for ${updated.hubBooking.appointmentDate} at ${updated.hubBooking.hubName}. SafeSwap Code: ${updated.safeSwapCode || 'NS-948201'}`,
        link: 'my-swaps.html'
      });
    }
    return updated;
  },

  completeHubTriage(requestId, triageData = {}, storeId) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    let updated = null;
    requests = requests.map(r => {
      if (r.id === requestId) {
        r.status = 'completed';
        r.triageResults = {
          passedPoints: triageData.passedPoints || 10,
          totalPoints: 10,
          checklist: triageData.checklist || {},
          technicianNotes: triageData.technicianNotes || 'All 10 hardware and security checkpoints passed 100%.',
          inspectedBy: triageData.inspectedBy || 'Certified Hub Tech #402',
          verifiedImei: triageData.verifiedImei || r.imeiNumber || '358920194829103',
          completedAt: new Date().toISOString()
        };
        r.completedAt = new Date().toISOString();
        r.certificateId = r.certificateId || ('CERT-' + Date.now());
        updated = r;
      }
      return r;
    });

    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    if (updated) {
      this.decrementListingStock(updated.listingId || updated.targetPhoneId, updated);

      this.logActivity(storeId || updated.storeId, {
        type: 'swap_completed',
        title: 'Swap Certified & Completed!',
        description: `Inspected & Completed: ${updated.targetPhoneModel} for ${updated.customerName}. Certificate #${updated.certificateId}`
      });

      this.createNotification(updated.customerUid, {
        type: 'swap_completed',
        title: '🎉 Swap Completed & Warranty Active!',
        message: `Congratulations! Your swap for ${updated.targetPhoneModel} is complete. Your 30-Day Testing Warranty Certificate is now active.`,
        link: `certificate.html?id=${updated.id}`
      });
    }
    return updated;
  },

  updateSwapRequestStatus(requestId, status, storeId) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    let updated = null;
    const normalizedStatus = normalizeSwapStatus(status);
    requests = requests.map(r => {
      if (r.id === requestId) {
        r.status = normalizedStatus;
        updated = r;
      }
      return r;
    });

    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    if (updated) {
      if (normalizedStatus === 'completed') {
        this.decrementListingStock(updated.listingId || updated.targetPhoneId, updated);
      }

      this.logActivity(storeId || updated.storeId, {
        type: normalizedStatus === 'accepted' ? 'swap_accepted' : normalizedStatus === 'rejected' ? 'swap_rejected' : 'swap_updated',
        title: 'Swap ' + normalizedStatus,
        description: 'Swap ' + normalizedStatus + ': ' + updated.targetPhoneModel + ' (' + updated.customerName + ')'
      });

      this.createNotification(updated.customerUid, {
        type: normalizedStatus === 'accepted' ? 'swap_accepted' : normalizedStatus === 'rejected' ? 'swap_rejected' : 'swap_updated',
        title: 'Swap ' + normalizedStatus,
        message: normalizedStatus === 'accepted' 
          ? `Great news! ${updated.storeName} accepted your swap request for ${updated.targetPhoneModel}. SafeSwap Code: ${updated.safeSwapCode || 'NS-849201'}. Tap to book your hub inspection.`
          : `${updated.storeName} has updated your swap request for ${updated.targetPhoneModel} to ${normalizedStatus}.`,
        link: 'my-swaps.html'
      });
    }

    return updated;
  },

  recordSwapPayment(requestId, paymentDetails = {}) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    let updated = null;
    requests = requests.map(r => {
      if (r.id === requestId || r.firestoreId === requestId) {
        r.paymentStatus = 'escrow_secured';
        r.paymentReference = paymentDetails.reference || r.paymentReference;
        r.paymentAmount = paymentDetails.amountInNaira || paymentDetails.amount || r.topupAmount;
        r.paymentChannel = paymentDetails.channel || 'paystack';
        r.paidAt = new Date().toISOString();
        updated = r;
      }
      return r;
    });

    safeSetItem(STORAGE_KEYS.SWAP_REQUESTS, requests);

    if (updated) {
      this.logActivity(updated.storeId, {
        type: 'escrow_secured',
        title: 'Escrow Payment Secured',
        description: `Customer paid ₦${Number(updated.paymentAmount || updated.topupAmount || 0).toLocaleString()} top-up into escrow for ${updated.targetPhoneModel}`
      });

      this.createNotification(updated.customerUid, {
        type: 'payment_success',
        title: 'Escrow Secured',
        message: `Your top-up of ₦${Number(updated.paymentAmount || updated.topupAmount || 0).toLocaleString()} has been safely locked in Paystack Escrow. Reference: ${updated.paymentReference}.`,
        link: 'my-swaps.html'
      });
    }

    return updated;
  },

  decrementListingStock(listingId, swapRequest = {}) {
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem(STORAGE_KEYS.LISTINGS)) || [];
    } catch {
      items = DEFAULT_LISTINGS;
    }

    let found = false;
    items = items.map(item => {
      const matchById = listingId && item.id === listingId;
      const matchByModel = swapRequest && (
        (item.model && swapRequest.targetPhoneModel && item.model.toLowerCase() === swapRequest.targetPhoneModel.toLowerCase()) ||
        (item.model && swapRequest.targetModel && item.model.toLowerCase() === swapRequest.targetModel.toLowerCase())
      ) && (!swapRequest.storeId || item.storeId === swapRequest.storeId);

      if (!found && (matchById || matchByModel)) {
        found = true;
        const currentQty = typeof item.quantityInStock === 'number' ? item.quantityInStock : 1;
        const newQty = Math.max(0, currentQty - 1);
        item.quantityInStock = newQty;
        if (newQty <= 0) {
          item.status = 'out_of_stock';
        }
      }
      return item;
    });

    localStorage.setItem(STORAGE_KEYS.LISTINGS, JSON.stringify(items));
    return found;
  },

  cancelSwapRequest(requestId) {
    let requests = [];
    try {
      requests = JSON.parse(localStorage.getItem(STORAGE_KEYS.SWAP_REQUESTS)) || [];
    } catch {
      requests = [];
    }

    const target = requests.find(r => r.id === requestId);
    requests = requests.filter(r => r.id !== requestId);
    localStorage.setItem(STORAGE_KEYS.SWAP_REQUESTS, JSON.stringify(requests));

    if (target) {
      this.logActivity(target.storeId, {
        type: 'swap_cancelled',
        title: 'Swap Cancelled by Swapper',
        description: `Cancelled swap: ${target.swapperPhoneModel} for ${target.targetPhoneModel}`
      });

      this.createNotification(target.customerUid, {
        type: 'swap_cancelled',
        title: 'Swap Request Cancelled',
        message: `You cancelled your proposal to swap ${target.swapperPhoneModel} for ${target.targetPhoneModel}.`,
        link: 'my-swaps.html'
      });
    }

    return true;
  },

  // --- USER LISTED DEVICES (PHONES USER HAS LISTED TO SWAP) ---
  getUserDevices(userId = 'user_guest') {
    let devices = [];
    try {
      devices = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_DEVICES)) || [];
    } catch {
      devices = [];
    }
    let userDevs = devices.filter(d => !d.userId || d.userId === userId || userId === 'user_guest');

    // If user has no explicit devices in USER_DEVICES, also check previously logged swap requests
    if (userDevs.length === 0) {
      const requests = this.getUserSwapRequests(userId);
      const seen = new Set();
      requests.forEach(r => {
        const devModel = r.model || (r.swapperPhoneModel ? r.swapperPhoneModel.split(' (')[0] : '');
        const devStorage = r.storageCapacity || r.swapperPhoneStorage || '128GB';
        const key = `${r.brand || r.swapperPhoneBrand || ''}_${devModel}_${devStorage}`;
        if (!seen.has(key) && devModel) {
          seen.add(key);
          const dev = {
            id: 'dev_legacy_' + r.id,
            userId: r.customerUid || userId,
            brand: r.brand || r.swapperPhoneBrand || 'Apple',
            model: devModel,
            storageCapacity: devStorage,
            ram: r.ram || '',
            condition: r.swapperPhoneCondition || 'Excellent',
            batteryHealth: r.swapperBattery || '90%',
            imeiNumber: r.imeiNumber || '',
            conditionTriage: r.conditionTriage || null,
            deviceMedia: r.deviceMedia || [],
            contactPhone: r.customerPhone || '',
            createdAt: r.createdAt || new Date().toISOString()
          };
          userDevs.push(dev);
        }
      });
    }

    // If still no devices found, also check onboarding device cache for this user
    if (userDevs.length === 0) {
      try {
        const obDevRaw = localStorage.getItem('naijaswap_user_device_' + userId) || localStorage.getItem('naijaswap_user_device');
        if (obDevRaw) {
          const obDev = JSON.parse(obDevRaw);
          if (obDev && obDev.model) {
            userDevs.push({
              id: 'dev_onboard_' + (userId || 'user'),
              userId: userId,
              brand: obDev.brand || 'Apple',
              model: obDev.model,
              storageCapacity: obDev.storage || '128GB',
              condition: 'Grade A - Pristine',
              batteryHealth: '88%+',
              estimatedValue: obDev.estimatedValue || 0,
              contactPhone: localStorage.getItem('naijaswap_user_whatsapp_' + userId) || '',
              createdAt: new Date().toISOString()
            });
          }
        }
      } catch (_) {}
    }

    // Ensure every user device has an up-to-date accurate estimated trade-in value
    userDevs.forEach(d => {
      if (!d.estimatedValue || Number(d.estimatedValue) <= 0) {
        try {
          const val = this.calculateTopUp(null, {
            brand: d.brand || 'Apple',
            model: d.model || 'Smartphone',
            storage: d.storageCapacity || d.storage || '128GB',
            condition: d.condition || 'Excellent',
            batteryHealth: d.batteryHealth || '90%',
            carrierLock: d.carrierLock || 'Factory Unlocked',
            conditionTriage: d.conditionTriage || {}
          });
          d.estimatedValue = val?.userTradeInCredit || 0;
        } catch (_) {}
      }
    });

    return userDevs;
  },

  async _saveDeviceToFirestore(device, uid = null) {
    const activeUid = (uid && uid !== 'user_guest') ? uid : (device.userId && device.userId !== 'user_guest' ? device.userId : 'user_guest');
    const now = new Date().toISOString();
    const firestoreDevice = {
      ...device,
      userId: activeUid,
      status: device.status || 'available_for_swap',
      updatedAt: now,
      createdAt: device.createdAt || now
    };

    // Clean device media so no base64 string blows up Firestore document limits
    if (Array.isArray(firestoreDevice.deviceMedia)) {
      firestoreDevice.deviceMedia = firestoreDevice.deviceMedia.map(m => ({
        name: m.name || '',
        size: m.size || '',
        type: m.type || '',
        dataUrl: (typeof m.dataUrl === 'string' && (m.dataUrl.startsWith('https://') || m.dataUrl.startsWith('http://'))) ? m.dataUrl : ''
      }));
    }

    // 1. Direct Firestore write to swapperDevices (for dealer marketplace trade-in demand)
    try {
      await setDoc(doc(db, 'swapperDevices', device.id), firestoreDevice, { merge: true });
    } catch (fsErr) {
      console.warn('[NaijaSwapData] swapperDevices Firestore write note:', fsErr);
    }

    // 2. Direct Firestore write to users/{uid}/devices if authenticated
    if (activeUid && activeUid !== 'user_guest') {
      try {
        await setDoc(doc(db, 'users', activeUid, 'devices', device.id), firestoreDevice, { merge: true });
      } catch (userErr) {
        console.warn('[NaijaSwapData] users/{uid}/devices Firestore write note:', userErr);
      }
    }

    // 3. Fallback via backend endpoint (Firebase Admin SDK)
    try {
      if (typeof saveSwapperDeviceBackend === 'function') {
        saveSwapperDeviceBackend(firestoreDevice).catch(() => {});
      } else {
        fetch('/api/swapper/device', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(firestoreDevice)
        }).catch(() => {});
      }
    } catch (_) {}

    return firestoreDevice;
  },

  async addUserDevice(userId = 'user_guest', deviceData = {}) {
    let devices = [];
    try {
      devices = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_DEVICES)) || [];
    } catch {
      devices = [];
    }

    // Resolve true authenticated UID across sessions
    let activeUid = (userId && userId !== 'user_guest') ? userId : null;
    if (!activeUid) {
      try {
        if (typeof auth !== 'undefined' && auth.currentUser?.uid) {
          activeUid = auth.currentUser.uid;
        } else {
          const stored = localStorage.getItem('naijaswap_user');
          if (stored) {
            const u = JSON.parse(stored);
            if (u && u.uid) activeUid = u.uid;
          }
        }
      } catch (_) {}
    }
    if (!activeUid) {
      activeUid = localStorage.getItem('naijaswap_last_uid') || 'user_guest';
    }

    const model = deviceData.model || 'Smartphone';
    const storageCapacity = deviceData.storageCapacity || deviceData.storage || '128GB';
    const imei = deviceData.imeiNumber || '';
    const devId = deviceData.id || ('dev_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6));

    // Calculate intelligent trade-in value for this newly added/updated device
    let estTradeInValue = 0;
    try {
      const calcRes = this.calculateTopUp(null, {
        brand: deviceData.brand || 'Apple',
        model,
        storage: storageCapacity,
        condition: deviceData.condition || 'Excellent',
        batteryHealth: deviceData.batteryHealth || '90%',
        carrierLock: deviceData.carrierLock || 'Factory Unlocked',
        repairHistory: deviceData.repairHistory,
        inclusions: deviceData.inclusions,
        conditionTriage: deviceData.conditionTriage || {}
      });
      estTradeInValue = calcRes?.userTradeInCredit || 0;
    } catch (_) {}

    // Process media: upload base64 images to Cloudinary if needed, and store secure URLs
    let cleanMedia = [];
    const rawMedia = Array.isArray(deviceData.deviceMedia) ? deviceData.deviceMedia.slice(0, 5) : [];
    for (let idx = 0; idx < rawMedia.length; idx++) {
      const m = rawMedia[idx];
      if (!m) continue;
      let url = m.dataUrl || m.url || '';
      if (typeof url === 'string' && url.startsWith('data:')) {
        try {
          if (typeof uploadToCloudinary === 'function') {
            const uploadedUrl = await uploadToCloudinary(url, `naijaswap/${activeUid || 'swappers'}/devices`);
            if (uploadedUrl) url = uploadedUrl;
          }
        } catch (cErr) {
          console.warn('[NaijaSwapData] Cloudinary media upload note:', cErr);
        }
      }
      cleanMedia.push({
        name: m.name || `Photo ${idx + 1}`,
        size: m.size || '',
        type: m.type || 'image/jpeg',
        dataUrl: url
      });
    }

    // Check if duplicate already exists for this user
    const existing = devices.find(d => 
      (d.userId === activeUid || d.userId === userId || !d.userId) && 
      d.model.toLowerCase() === model.toLowerCase() && 
      d.storageCapacity.toLowerCase() === storageCapacity.toLowerCase() &&
      (!imei || !d.imeiNumber || d.imeiNumber === imei)
    );

    if (existing) {
      // Update existing device
      existing.userId = activeUid;
      existing.condition = deviceData.condition || existing.condition;
      existing.color = deviceData.color || existing.color;
      existing.batteryHealth = deviceData.batteryHealth || existing.batteryHealth;
      existing.carrierLock = deviceData.carrierLock || existing.carrierLock;
      existing.repairHistory = deviceData.repairHistory || existing.repairHistory;
      existing.inclusions = deviceData.inclusions || existing.inclusions;
      existing.estimatedValue = estTradeInValue || existing.estimatedValue || 0;
      existing.accountCleanCheck = deviceData.accountCleanCheck !== undefined ? deviceData.accountCleanCheck : existing.accountCleanCheck;
      if (cleanMedia && cleanMedia.length > 0) {
        existing.deviceMedia = cleanMedia;
      }
      existing.updatedAt = new Date().toISOString();
      safeSetItem(STORAGE_KEYS.USER_DEVICES, devices);

      // Save to Cloud Firestore
      await this._saveDeviceToFirestore(existing, activeUid);
      return existing;
    }

    const newDevice = {
      id: devId,
      userId: activeUid,
      brand: deviceData.brand || 'Apple',
      model,
      storageCapacity,
      color: deviceData.color || 'Standard',
      ram: deviceData.ram || '',
      condition: deviceData.condition || 'Excellent',
      batteryHealth: deviceData.batteryHealth || (deviceData.conditionTriage?.batteryHealth ? `${deviceData.conditionTriage.batteryHealth}%` : '90%'),
      carrierLock: deviceData.carrierLock || 'Factory Unlocked',
      repairHistory: deviceData.repairHistory || 'All Original (Never Repaired)',
      inclusions: deviceData.inclusions || 'Device Only',
      accountCleanCheck: deviceData.accountCleanCheck !== undefined ? deviceData.accountCleanCheck : true,
      imeiNumber: imei,
      estimatedValue: estTradeInValue,
      conditionTriage: deviceData.conditionTriage || null,
      deviceMedia: cleanMedia,
      contactPhone: deviceData.contactPhone || '',
      status: 'available_for_swap',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    devices.unshift(newDevice);
    safeSetItem(STORAGE_KEYS.USER_DEVICES, devices);

    // Primary cloud persistence to Firestore
    await this._saveDeviceToFirestore(newDevice, activeUid);

    return newDevice;
  },

  async syncLocalDevicesToCloud(userId) {
    if (!userId || userId === 'user_guest') return;
    try {
      let devices = [];
      try {
        devices = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_DEVICES)) || [];
      } catch {
        devices = [];
      }
      if (devices.length === 0) return;

      for (const dev of devices) {
        if (!dev.userId || dev.userId === 'user_guest') {
          dev.userId = userId;
        }
        await this._saveDeviceToFirestore(dev, userId);
      }
      safeSetItem(STORAGE_KEYS.USER_DEVICES, devices);
      console.log(`[NaijaSwapData] Synced ${devices.length} local devices to Firestore for user ${userId}`);
    } catch (e) {
      console.warn('[NaijaSwapData] syncLocalDevicesToCloud note:', e);
    }
  },

  async getUserDevicesRemote(userId = 'user_guest') {
    let effectiveUid = (userId && userId !== 'user_guest') ? userId : null;
    if (!effectiveUid) {
      try {
        if (typeof auth !== 'undefined' && auth.currentUser?.uid) {
          effectiveUid = auth.currentUser.uid;
        } else {
          const stored = localStorage.getItem('naijaswap_user');
          if (stored) {
            const u = JSON.parse(stored);
            if (u && u.uid) effectiveUid = u.uid;
          }
        }
      } catch (_) {}
    }

    const localDevs = this.getUserDevices(effectiveUid || userId);
    const map = new Map();
    localDevs.forEach(d => map.set(d.id, d));

    if (effectiveUid && effectiveUid !== 'user_guest') {
      try {
        // Query users/{effectiveUid}/devices
        const snap = await getDocs(collection(db, 'users', effectiveUid, 'devices'));
        if (!snap.empty) {
          snap.docs.forEach(d => {
            const data = { id: d.id, ...d.data() };
            map.set(d.id, { ...(map.get(d.id) || {}), ...data });
          });
        }
        // Also query swapperDevices for this user
        try {
          const q = query(collection(db, 'swapperDevices'), where('userId', '==', effectiveUid));
          const swapperSnap = await getDocs(q);
          if (!swapperSnap.empty) {
            swapperSnap.docs.forEach(d => {
              const data = { id: d.id, ...d.data() };
              map.set(d.id, { ...(map.get(d.id) || {}), ...data });
            });
          }
        } catch (_) {}
      } catch (e) {
        console.warn('[NaijaSwapData] getUserDevicesRemote Firestore error:', e);
        // Try backend API fallback
        try {
          const res = await fetch(`/api/swapper/devices?userId=${encodeURIComponent(effectiveUid)}`);
          if (res.ok) {
            const json = await res.json();
            if (Array.isArray(json.devices)) {
              json.devices.forEach(d => map.set(d.id, { ...(map.get(d.id) || {}), ...d }));
            }
          }
        } catch (_) {}
      }
    }

    const combined = Array.from(map.values());
    safeSetItem(STORAGE_KEYS.USER_DEVICES, combined);
    return combined;
  },

  async deleteUserDevice(deviceId, userId = null) {
    let devices = [];
    try {
      devices = JSON.parse(localStorage.getItem(STORAGE_KEYS.USER_DEVICES)) || [];
    } catch {
      devices = [];
    }
    devices = devices.filter(d => d.id !== deviceId);
    safeSetItem(STORAGE_KEYS.USER_DEVICES, devices);

    let effectiveUid = (userId && userId !== 'user_guest') ? userId : null;
    if (!effectiveUid && typeof auth !== 'undefined' && auth.currentUser?.uid) {
      effectiveUid = auth.currentUser.uid;
    }

    try {
      await deleteDoc(doc(db, 'swapperDevices', deviceId)).catch(() => {});
      if (effectiveUid && effectiveUid !== 'user_guest') {
        await deleteDoc(doc(db, 'users', effectiveUid, 'devices', deviceId)).catch(() => {});
      }
      fetch(`/api/swapper/device/${encodeURIComponent(deviceId)}?userId=${encodeURIComponent(effectiveUid || '')}`, {
        method: 'DELETE'
      }).catch(() => {});
    } catch (_) {}
    return true;
  },

  async getLiveSwapperLeads(limitCount = 6) {
    try {
      let snap;
      try {
        const q = query(
          collection(db, 'swapperDevices'),
          orderBy('createdAt', 'desc'),
          limit(limitCount)
        );
        snap = await getDocs(q);
      } catch (_) {
        snap = await getDocs(query(collection(db, 'swapperDevices'), limit(limitCount)));
      }
      const list = [];
      snap.forEach(d => {
        list.push({ id: d.id, ...d.data() });
      });
      if (list.length > 0) return list;
    } catch (_) {}

    // Fallback to backend API endpoint
    try {
      const res = await fetch(`/api/swapper/devices?limit=${limitCount}`);
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.devices) && json.devices.length > 0) {
          return json.devices;
        }
      }
    } catch (_) {}

    // Fallback to locally stored swapper devices
    const local = this.getUserDevices();
    if (local && local.length > 0) return local.slice(0, limitCount);

    // Starter sample swapper demand leads for new stores
    return [
      { id: 'lead-1', brand: 'Apple', model: 'iPhone 11', storageCapacity: '128GB', condition: 'Grade A - Excellent', estimatedValue: 285000, targetSwap: 'iPhone 13 Pro', whatsappNumber: '2348000000000', location: 'Ikeja Hub, Lagos' },
      { id: 'lead-2', brand: 'Samsung', model: 'Galaxy S21 5G', storageCapacity: '256GB', condition: 'Grade A - Pristine', estimatedValue: 340000, targetSwap: 'iPhone 14 / S23', whatsappNumber: '2348000000000', location: 'Computer Village' },
      { id: 'lead-3', brand: 'Apple', model: 'iPhone 12 Pro', storageCapacity: '128GB', condition: 'Grade A', estimatedValue: 480000, targetSwap: 'iPhone 15 Pro Max', whatsappNumber: '2348000000000', location: 'Lekki Hub, Lagos' }
    ];
  },

  calculateTopUpForDevice(targetListingId, userDevice) {
    if (!userDevice) return { isValid: false, error: 'No device provided' };
    return this.calculateTopUp(targetListingId, {
      brand: userDevice.brand,
      model: userDevice.model,
      storage: userDevice.storageCapacity || userDevice.storage || '128GB',
      condition: userDevice.condition || 'Excellent',
      batteryHealth: userDevice.batteryHealth,
      conditionTriage: userDevice.conditionTriage || {}
    });
  },

  verifyDealerPrice(brand, model, storage, conditionGrade, deviceStatus, proposedPrice) {
    const marketPrice = this.calculateMarketPrice(brand, model, storage, conditionGrade, deviceStatus);
    const priceNum = Number(proposedPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      return { valid: false, reason: 'Price must be a positive number.' };
    }
    const ratio = priceNum / marketPrice;
    if (ratio < 0.65) {
      return { 
        valid: false, 
        isWarning: true, 
        marketPrice,
        marketPriceFormatted: '₦' + marketPrice.toLocaleString(),
        reason: `Price (₦${priceNum.toLocaleString()}) is unusually low (>35% below estimated market value of ₦${marketPrice.toLocaleString()}). Please double-check.` 
      };
    }
    if (ratio > 1.45) {
      return { 
        valid: false, 
        isWarning: true, 
        marketPrice,
        marketPriceFormatted: '₦' + marketPrice.toLocaleString(),
        reason: `Price (₦${priceNum.toLocaleString()}) is unusually high (>45% above estimated market value of ₦${marketPrice.toLocaleString()}).` 
      };
    }
    return { valid: true, marketPrice, marketPriceFormatted: '₦' + marketPrice.toLocaleString() };
  },

  // --- ACTIVITY AUDIT LOG ---
  logActivity(storeId, activityData) {
    let logs = [];
    try {
      logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG)) || [];
    } catch {
      logs = [];
    }

    const newLog = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      storeId: storeId || 'store_prime',
      type: activityData.type || 'general',
      category: activityData.category || (activityData.type?.includes('swap') ? 'swap' : activityData.type?.includes('listing') || activityData.type?.includes('price') || activityData.type?.includes('stock') ? 'inventory' : activityData.type?.includes('inspection') ? 'inspection' : activityData.type?.includes('kyc') || activityData.type?.includes('auth') ? 'security' : 'general'),
      title: activityData.title || 'Store Activity',
      description: activityData.description || '',
      customerName: activityData.customerName || '',
      customerLocation: activityData.customerLocation || '',
      relatedId: activityData.relatedId || '',
      amount: activityData.amount || '',
      deviceModel: activityData.deviceModel || '',
      createdAt: new Date().toISOString()
    };

    logs.unshift(newLog);
    if (logs.length > 100) logs = logs.slice(0, 100);
    localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(logs));
    return newLog;
  },

  _synthesizeBaselineActivities(storeId, listings = []) {
    if (!storeId) return [];
    const now = Date.now();
    const synth = [
      {
        id: `act_${storeId}_kyc`,
        storeId,
        uid: storeId,
        action: 'store_kyc_approved',
        type: 'kyc_verified',
        category: 'security',
        title: 'Store KYC & Physical Address Verified',
        description: 'Store credentials, CAC registration, and physical premises verified by NaijaSwap Operations.',
        customerLocation: listings[0]?.location || 'Lagos, Nigeria',
        createdAt: new Date(now - 86400000 * 2).toISOString()
      },
      {
        id: `act_${storeId}_sub`,
        storeId,
        uid: storeId,
        action: 'subscription_activated',
        type: 'subscription_renewed',
        category: 'security',
        title: '⭐ Pro Partner Subscription Activated',
        description: 'Unlimited device listings and priority customer swap trade-in routing active at ₦9,900/month.',
        amount: '₦9,900 / mo',
        createdAt: new Date(now - 86400000 * 1.8).toISOString()
      }
    ];

    if (Array.isArray(listings) && listings.length > 0) {
      listings.slice(0, 4).forEach((item, idx) => {
        const model = item.model || 'Smartphone';
        const price = Number(item.cashOutrightPrice || item.price || 0);
        synth.push({
          id: `act_${storeId}_listing_${idx + 1}`,
          storeId,
          uid: storeId,
          action: 'listing_published',
          type: 'listing_added',
          category: 'inventory',
          title: `${model} Published to Marketplace`,
          description: `Added ${item.storage || '128GB'} (${item.conditionGrade || item.condition || 'Pristine'}) to active store inventory.`,
          deviceModel: model,
          amount: price > 0 ? `₦${price.toLocaleString()}` : '',
          customerLocation: item.location || 'Lagos, Nigeria',
          createdAt: new Date(now - (86400000 * 1.5) + (idx * 3600000 * 4)).toISOString()
        });
      });

    }

    return synth;
  },

  getStoreActivity(storeId) {
    let logs = [];
    try {
      logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG)) || [];
    } catch {
      logs = [];
    }
    if (!Array.isArray(logs)) logs = [];
    if (!storeId) return logs;
    let storeLogs = logs.filter(l => l.storeId === storeId || l.uid === storeId);
    if (storeLogs.length > 0) return storeLogs;

    // Fallback synthesize from store's local listings
    const storeListings = this.getStoreListings(storeId);
    if (storeListings && storeListings.length > 0) {
      const generated = this._synthesizeBaselineActivities(storeId, storeListings);
      const combined = [...logs, ...generated];
      try { localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(combined)); } catch (_) {}
      return generated;
    }
    return [];
  },

  async getStoreActivityRemote(storeId) {
    if (!storeId) return this.getStoreActivity(storeId);
    try {
      let remoteLogs = [];
      try {
        const q = query(collection(db, 'auditLogs'), where('storeId', '==', storeId), limit(50));
        const snap = await getDocs(q);
        remoteLogs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      } catch (err) {
        console.warn('[NaijaSwapData] Firestore auditLogs storeId query note:', err.message);
      }

      if (remoteLogs.length === 0) {
        try {
          const q2 = query(collection(db, 'auditLogs'), where('uid', '==', storeId), limit(50));
          const snap2 = await getDocs(q2);
          remoteLogs = snap2.docs.map(d => ({ id: d.id, ...d.data() }));
        } catch (_) {}
      }

      if (remoteLogs.length > 0) {
        remoteLogs.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        let cached = [];
        try { cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG)) || []; } catch (_) {}
        const others = cached.filter(l => l.storeId !== storeId && l.uid !== storeId);
        const combined = [...remoteLogs, ...others];
        try { localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(combined)); } catch (_) {}
        return remoteLogs;
      }

      // If no logs in Firestore, fetch listings and synthesize
      const remoteListings = await this.getStoreListingsRemote(storeId);
      const generated = this._synthesizeBaselineActivities(storeId, remoteListings);
      if (generated.length > 0) {
        let cached = [];
        try { cached = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG)) || []; } catch (_) {}
        const others = cached.filter(l => l.storeId !== storeId && l.uid !== storeId);
        try { localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify([...generated, ...others])); } catch (_) {}
        return generated;
      }

      return this.getStoreActivity(storeId);
    } catch (e) {
      console.warn('[NaijaSwapData] getStoreActivityRemote fallback:', e);
      return this.getStoreActivity(storeId);
    }
  },

  clearStoreActivity(storeId) {
    let logs = [];
    try {
      logs = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACTIVITY_LOG)) || [];
    } catch {
      logs = [];
    }
    if (!storeId || storeId === 'store_prime') {
      logs = [];
    } else {
      logs = logs.filter(l => l.storeId !== storeId && l.storeId !== 'store_prime' && l.uid !== storeId);
    }
    localStorage.setItem(STORAGE_KEYS.ACTIVITY_LOG, JSON.stringify(logs));
    return true;
  },

  // --- OVERVIEW METRICS FOR STORE DASHBOARD ---
  getStoreStats(storeId) {
    const listings = this.getStoreListings(storeId);
    const requests = this.getStoreSwapRequests(storeId);

    const activeListings = listings.filter(l => {
      const st = String(l.status || 'active').toLowerCase();
      const inStock = l.quantityInStock === undefined || Number(l.quantityInStock) > 0;
      return (st === 'active' || st === 'published') && st !== 'out_of_stock' && st !== 'archived' && st !== 'deleted' && inStock;
    }).length;

    const totalRequests = requests.length;
    const pendingRequests = requests.filter(r => {
      const st = normalizeSwapStatus(r.status);
      return st === 'pending' || st === 'reviewed';
    }).length;
    const completedSwaps = requests.filter(r => {
      const st = normalizeSwapStatus(r.status);
      return st === 'completed' || st === 'accepted' || st === 'inspection_passed';
    }).length;

    return {
      activeListings,
      totalRequests,
      pendingRequests,
      completedSwaps
    };
  },

  async getStoreStatsRemote(storeId) {
    if (!storeId) return this.getStoreStats(storeId);
    try {
      const [listings, requests] = await Promise.all([
        this.getStoreListingsRemote(storeId),
        this.getStoreSwapRequestsRemote(storeId)
      ]);

      const activeListings = listings.filter(l => {
        const st = String(l.status || 'active').toLowerCase();
        const inStock = l.quantityInStock === undefined || Number(l.quantityInStock) > 0;
        return (st === 'active' || st === 'published') && st !== 'out_of_stock' && st !== 'archived' && st !== 'deleted' && inStock;
      }).length;

      const totalRequests = requests.length;
      const pendingRequests = requests.filter(r => {
        const st = normalizeSwapStatus(r.status);
        return st === 'pending' || st === 'reviewed';
      }).length;
      const completedSwaps = requests.filter(r => {
        const st = normalizeSwapStatus(r.status);
        return st === 'completed' || st === 'accepted' || st === 'inspection_passed';
      }).length;

      return {
        activeListings,
        totalRequests,
        pendingRequests,
        completedSwaps
      };
    } catch (e) {
      console.warn('[NaijaSwapData] getStoreStatsRemote error:', e);
      return this.getStoreStats(storeId);
    }
  },

  // --- RELATIVE TIME FORMATTER ---
  formatRelativeTime(isoString) {
    if (!isoString) return 'Just now';
    const date = new Date(isoString);
    const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

    if (diffSeconds < 60) return 'Just now';
    if (diffSeconds < 3600) return Math.floor(diffSeconds / 60) + 'm ago';
    if (diffSeconds < 86400) return Math.floor(diffSeconds / 3600) + 'h ago';
    if (diffSeconds < 604800) return Math.floor(diffSeconds / 86400) + 'd ago';
    return date.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
  },

  // --- NOTIFICATIONS & ALERTS SYSTEM ---
  getUserNotifications(userId) {
    let notifs = [];
    try {
      notifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || [];
    } catch {
      notifs = [];
    }
    if (!userId || userId === 'all') return notifs;
    return notifs.filter(n => !n.userId || n.userId === userId || n.userId === 'user_guest' || userId === 'user_guest');
  },

  createNotification(userId, notifData) {
    let notifs = [];
    try {
      notifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || [];
    } catch {
      notifs = [];
    }

    const newNotif = {
      id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      userId: userId || 'user_guest',
      type: notifData.type || 'general', // 'swap_submitted', 'swap_accepted', 'swap_declined', 'swap_cancelled', 'system'
      title: notifData.title || 'Notification',
      message: notifData.message || '',
      link: notifData.link || 'alerts.html',
      isRead: false,
      createdAt: new Date().toISOString()
    };

    notifs.unshift(newNotif);
    if (notifs.length > 50) notifs = notifs.slice(0, 50);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
    return newNotif;
  },

  markNotificationRead(notifId) {
    let notifs = [];
    try {
      notifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || [];
    } catch {
      notifs = [];
    }

    notifs = notifs.map(n => {
      if (n.id === notifId) n.isRead = true;
      return n;
    });

    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
    return true;
  },

  markAllNotificationsRead(userId) {
    let notifs = [];
    try {
      notifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || [];
    } catch {
      notifs = [];
    }

    notifs = notifs.map(n => {
      if (!userId || n.userId === userId || n.userId === 'user_guest' || userId === 'user_guest') {
        n.isRead = true;
      }
      return n;
    });

    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
    return true;
  },

  clearAllNotifications(userId) {
    let notifs = [];
    try {
      notifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || [];
    } catch {
      notifs = [];
    }

    if (!userId || userId === 'all') {
      notifs = [];
    } else {
      notifs = notifs.filter(n => n.userId && n.userId !== userId && n.userId !== 'user_guest');
    }

    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
    return true;
  },

  deleteNotification(notifId) {
    let notifs = [];
    try {
      notifs = JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTIFICATIONS)) || [];
    } catch {
      notifs = [];
    }

    notifs = notifs.filter(n => n.id !== notifId);
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifs));
    return true;
  },

  getUnreadNotificationsCount(userId) {
    const list = this.getUserNotifications(userId);
    return list.filter(n => !n.isRead).length;
  },

  async getStoreReviews(storeId) {
    if (!storeId) return [];
    try {
      if (db) {
        const q = query(
          collection(db, 'reviews'),
          where('storeId', '==', storeId),
          orderBy('createdAt', 'desc'),
          limit(20)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          return snap.docs.map(d => ({ id: d.id, ...d.data() }));
        }
      }
    } catch (e) {
      console.warn('Firestore reviews fetch failed, using saved local reviews', e);
    }

    try {
      const local = JSON.parse(localStorage.getItem(STORAGE_KEYS.REVIEWS) || '[]');
      return local.filter(r => r.storeId === storeId);
    } catch {
      return [];
    }
  },

  async addStoreReview(reviewData) {
    return createReviewBackend(reviewData);
  },

  getStoreRatingSummary(reviews = []) {
    if (!reviews || reviews.length === 0) {
      return { averageRating: 5.0, count: 0, formatted: '5.0 ★ (New Verified Hub)' };
    }
    const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0);
    const avg = (sum / reviews.length).toFixed(1);
    return {
      averageRating: parseFloat(avg),
      count: reviews.length,
      formatted: `${avg} ★ (${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'})`
    };
  }
};

NaijaSwapData.DEFAULT_LISTINGS = DEFAULT_LISTINGS;
export { DEFAULT_LISTINGS };

if (typeof module !== 'undefined') {
  module.exports = { NaijaSwapData, DEFAULT_LISTINGS };
}
