// services/ai-valuation-service.js
// NaijaSwap Intelligent AI & Algorithmic Smartphone Valuation Engine
// Tuned for Nigerian Marketplace (Lagos Computer Village, Abuja Banex, Port Harcourt Garrison)

const dns = require('dns');
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (_) {}

/**
 * Baseline clean trade-in values (Grade A, 128GB, Factory Unlocked, 90%+ Battery) in NGN.
 */
const TRADE_IN_BASELINES = {
  // --- Apple iPhones ---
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

  // --- Samsung Galaxy ---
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

  // --- Google Pixel ---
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

  // --- Tecno ---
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

  // --- Infinix ---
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

  // --- Xiaomi & Redmi ---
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

  // --- OnePlus ---
  'oneplus 12': 920000,
  'oneplus 12r': 640000,
  'oneplus 11': 550000,
  'oneplus 10 pro': 380000,
  'oneplus nord 3 5g': 340000
};

// Storage Multipliers (Reference = 128GB)
const STORAGE_MULTIPLIERS = {
  '32GB': 0.78,
  '64GB': 0.88,
  '128GB': 1.00,
  '256GB': 1.12,
  '512GB': 1.25,
  '1TB': 1.38,
  '2TB': 1.50
};

// Condition Multipliers
const CONDITION_MULTIPLIERS = {
  'Brand New Sealed': 1.25,
  'Brand New': 1.25,
  'Open Box': 1.10,
  'Flawless (Like New)': 1.10,
  'Grade A - Pristine': 1.00,
  'Grade A': 1.00,
  'Pristine': 1.00,
  'Excellent': 0.96,
  'Grade B - Good': 0.88,
  'Grade B': 0.88,
  'Good': 0.88,
  'Very Good': 0.90,
  'Grade C - Fair': 0.75,
  'Grade C': 0.75,
  'Fair': 0.75,
  'Damaged': 0.50
};

// Carrier SIM Lock Multipliers
const CARRIER_MULTIPLIERS = {
  'Factory Unlocked': 1.00,
  'Chip / JV Unlocked': 0.78,
  'Chip / JV / Gevey Unlocked (R-SIM)': 0.78,
  'Network Locked': 0.65
};

/**
 * Normalizes user input model string and extracts model name without brand redundancy.
 */
function normalizeModelKey(brand = '', model = '') {
  let b = String(brand || '').toLowerCase().trim();
  let m = String(model || '').toLowerCase().trim();

  // Strip parenthetical text like "(256GB)" or "(8GB RAM)"
  m = m.replace(/\(.*?\)/g, '').trim();

  // Remove duplicated brand prefix
  if (b && m.startsWith(b + ' ')) {
    m = m.slice(b.length + 1).trim();
  }

  // Remove generic terms
  m = m.replace(/\b5g\b/g, '').replace(/\b4g\b/g, '').trim();
  m = m.replace(/\s+/g, ' ');

  return m;
}

/**
 * Finds best baseline match by specificity (longest matched key first).
 */
function findBaselinePrice(brand = '', model = '') {
  const norm = normalizeModelKey(brand, model);
  const rawModel = String(model || '').toLowerCase();
  const bLower = String(brand || '').toLowerCase();

  // 1. Direct match on normalized key
  if (TRADE_IN_BASELINES[norm]) {
    return { basePrice: TRADE_IN_BASELINES[norm], matchedKey: norm, confidence: 'exact' };
  }

  // 2. Direct match on raw model
  if (TRADE_IN_BASELINES[rawModel]) {
    return { basePrice: TRADE_IN_BASELINES[rawModel], matchedKey: rawModel, confidence: 'exact' };
  }

  // 3. Search catalog sorted by length descending so "iphone 16 pro max" matches before "iphone 16"
  const sortedKeys = Object.keys(TRADE_IN_BASELINES).sort((a, b) => b.length - a.length);

  for (const k of sortedKeys) {
    if (norm === k || norm.startsWith(k + ' ') || norm.includes(' ' + k + ' ') || norm.endsWith(' ' + k)) {
      return { basePrice: TRADE_IN_BASELINES[k], matchedKey: k, confidence: 'high' };
    }
    if (rawModel.includes(k)) {
      return { basePrice: TRADE_IN_BASELINES[k], matchedKey: k, confidence: 'high' };
    }
  }

  // 4. Substring fallback if key is inside input
  const subMatch = sortedKeys.find(k => norm.includes(k) || k.includes(norm));
  if (subMatch) {
    return { basePrice: TRADE_IN_BASELINES[subMatch], matchedKey: subMatch, confidence: 'fuzzy' };
  }

  // 5. Intelligent Generation & Tier Heuristics (no more arbitrary 200k/350k fallback)
  if (bLower.includes('apple') || norm.includes('iphone')) {
    if (norm.includes('16')) {
      const isProMax = norm.includes('max');
      const isPro = norm.includes('pro');
      return { basePrice: isProMax ? 1950000 : (isPro ? 1650000 : 1150000), matchedKey: 'iphone 16 series (inferred)', confidence: 'inferred' };
    }
    if (norm.includes('15')) {
      const isProMax = norm.includes('max');
      const isPro = norm.includes('pro');
      return { basePrice: isProMax ? 1450000 : (isPro ? 1200000 : 850000), matchedKey: 'iphone 15 series (inferred)', confidence: 'inferred' };
    }
    if (norm.includes('14')) {
      const isPro = norm.includes('pro');
      return { basePrice: isPro ? 900000 : 620000, matchedKey: 'iphone 14 series (inferred)', confidence: 'inferred' };
    }
    if (norm.includes('13')) return { basePrice: norm.includes('pro') ? 680000 : 520000, matchedKey: 'iphone 13 series (inferred)', confidence: 'inferred' };
    if (norm.includes('12')) return { basePrice: norm.includes('pro') ? 470000 : 380000, matchedKey: 'iphone 12 series (inferred)', confidence: 'inferred' };
    if (norm.includes('11')) return { basePrice: norm.includes('pro') ? 340000 : 280000, matchedKey: 'iphone 11 series (inferred)', confidence: 'inferred' };
    return { basePrice: 200000, matchedKey: 'apple older (inferred)', confidence: 'fallback' };
  }

  if (bLower.includes('samsung') || norm.includes('galaxy')) {
    if (norm.includes('s24')) return { basePrice: norm.includes('ultra') ? 1400000 : 880000, matchedKey: 'galaxy s24 (inferred)', confidence: 'inferred' };
    if (norm.includes('s23')) return { basePrice: norm.includes('ultra') ? 950000 : 580000, matchedKey: 'galaxy s23 (inferred)', confidence: 'inferred' };
    if (norm.includes('s22')) return { basePrice: norm.includes('ultra') ? 680000 : 420000, matchedKey: 'galaxy s22 (inferred)', confidence: 'inferred' };
    if (norm.includes('fold')) return { basePrice: 900000, matchedKey: 'galaxy fold (inferred)', confidence: 'inferred' };
    if (norm.includes('flip')) return { basePrice: 550000, matchedKey: 'galaxy flip (inferred)', confidence: 'inferred' };
    if (norm.includes('a5')) return { basePrice: 380000, matchedKey: 'galaxy a5x (inferred)', confidence: 'inferred' };
    if (norm.includes('a3') || norm.includes('a2')) return { basePrice: 250000, matchedKey: 'galaxy a-series (inferred)', confidence: 'inferred' };
    return { basePrice: 280000, matchedKey: 'samsung general (inferred)', confidence: 'fallback' };
  }

  if (bLower.includes('google') || norm.includes('pixel')) {
    if (norm.includes('9')) return { basePrice: norm.includes('pro') ? 1200000 : 850000, matchedKey: 'pixel 9 series (inferred)', confidence: 'inferred' };
    if (norm.includes('8')) return { basePrice: norm.includes('pro') ? 750000 : 540000, matchedKey: 'pixel 8 series (inferred)', confidence: 'inferred' };
    if (norm.includes('7')) return { basePrice: norm.includes('pro') ? 460000 : 340000, matchedKey: 'pixel 7 series (inferred)', confidence: 'inferred' };
    return { basePrice: 260000, matchedKey: 'pixel general (inferred)', confidence: 'fallback' };
  }

  if (bLower.includes('tecno') || norm.includes('camon') || norm.includes('phantom') || norm.includes('spark')) {
    if (norm.includes('phantom')) return { basePrice: 550000, matchedKey: 'tecno phantom (inferred)', confidence: 'inferred' };
    if (norm.includes('camon 30')) return { basePrice: 300000, matchedKey: 'tecno camon 30 (inferred)', confidence: 'inferred' };
    if (norm.includes('camon 20')) return { basePrice: 200000, matchedKey: 'tecno camon 20 (inferred)', confidence: 'inferred' };
    if (norm.includes('spark')) return { basePrice: 160000, matchedKey: 'tecno spark (inferred)', confidence: 'inferred' };
    return { basePrice: 180000, matchedKey: 'tecno general (inferred)', confidence: 'fallback' };
  }

  if (bLower.includes('infinix') || norm.includes('note') || norm.includes('zero') || norm.includes('hot')) {
    if (norm.includes('zero')) return { basePrice: 280000, matchedKey: 'infinix zero (inferred)', confidence: 'inferred' };
    if (norm.includes('gt')) return { basePrice: 310000, matchedKey: 'infinix gt (inferred)', confidence: 'inferred' };
    if (norm.includes('note 40')) return { basePrice: 260000, matchedKey: 'infinix note 40 (inferred)', confidence: 'inferred' };
    if (norm.includes('note 30')) return { basePrice: 190000, matchedKey: 'infinix note 30 (inferred)', confidence: 'inferred' };
    if (norm.includes('hot')) return { basePrice: 150000, matchedKey: 'infinix hot (inferred)', confidence: 'inferred' };
    return { basePrice: 175000, matchedKey: 'infinix general (inferred)', confidence: 'fallback' };
  }

  if (bLower.includes('xiaomi') || norm.includes('redmi') || norm.includes('poco')) {
    if (norm.includes('14') || norm.includes('13')) return { basePrice: 500000, matchedKey: 'xiaomi flagship (inferred)', confidence: 'inferred' };
    if (norm.includes('poco')) return { basePrice: 380000, matchedKey: 'poco series (inferred)', confidence: 'inferred' };
    if (norm.includes('note 13')) return { basePrice: 280000, matchedKey: 'redmi note 13 (inferred)', confidence: 'inferred' };
    if (norm.includes('13c') || norm.includes('12')) return { basePrice: 130000, matchedKey: 'redmi budget (inferred)', confidence: 'inferred' };
    return { basePrice: 220000, matchedKey: 'xiaomi general (inferred)', confidence: 'fallback' };
  }

  return { basePrice: 250000, matchedKey: 'generic modern smartphone', confidence: 'fallback' };
}

/**
 * Calculates deterministic, highly accurate valuation for a smartphone based on 2026 Nigerian market dynamics.
 */
function calculateAlgorithmicValuation(specs = {}) {
  const {
    brand = 'Apple',
    model = 'iPhone 13',
    storage = '128GB',
    storageCapacity = storage,
    condition = 'Excellent',
    conditionGrade = condition,
    deviceStatus = 'UK Used/Pre-owned',
    batteryHealth = 90,
    carrierLock = 'Factory Unlocked',
    repairHistory = 'All Original (Never Repaired)',
    inclusions = 'Device Only',
    conditionTriage = {}
  } = specs;

  const effectiveStorage = String(storageCapacity || storage || '128GB').toUpperCase();
  const baselineInfo = findBaselinePrice(brand, model);
  const baseCredit = baselineInfo.basePrice;

  // 1. Storage Multiplier
  let storFactor = 1.0;
  for (const [stKey, factor] of Object.entries(STORAGE_MULTIPLIERS)) {
    if (effectiveStorage.includes(stKey)) {
      storFactor = factor;
      break;
    }
  }

  // 2. Condition & Status Multiplier
  let condFactor = 1.0;
  const statusStr = String(deviceStatus || '').toLowerCase();
  const gradeStr = String(conditionGrade || condition || '').toLowerCase();

  if (statusStr.includes('brand new')) {
    condFactor = 1.25;
  } else if (statusStr.includes('open box') || statusStr.includes('like new') || gradeStr.includes('pristine')) {
    condFactor = 1.08;
  } else if (gradeStr.includes('excellent') || gradeStr.includes('grade a')) {
    condFactor = 1.00;
  } else if (gradeStr.includes('good') || gradeStr.includes('grade b') || gradeStr.includes('very good')) {
    condFactor = 0.88;
  } else if (gradeStr.includes('fair') || gradeStr.includes('grade c')) {
    condFactor = 0.75;
  } else if (gradeStr.includes('damaged')) {
    condFactor = 0.50;
  }

  // 3. Carrier SIM Lock Multiplier
  let lockFactor = 1.0;
  const lockStr = String(carrierLock || '').toLowerCase();
  if (lockStr.includes('chip') || lockStr.includes('jv') || lockStr.includes('gevey') || lockStr.includes('r-sim')) {
    lockFactor = CARRIER_MULTIPLIERS['Chip / JV Unlocked'];
  } else if (lockStr.includes('network locked') || (lockStr.includes('locked') && !lockStr.includes('unlocked'))) {
    lockFactor = CARRIER_MULTIPLIERS['Network Locked'];
  }

  let valuation = baseCredit * storFactor * condFactor * lockFactor;
  const itemizedDeductions = [];
  const itemizedBonuses = [];

  // 4. Battery Health Evaluation
  const batNum = parseInt(String(batteryHealth).replace(/\D/g, ''), 10) || 90;
  if (batNum < 80) {
    const batteryDeduction = 40000;
    valuation = Math.max(30000, valuation - batteryDeduction);
    itemizedDeductions.push(`Battery Service Required (${batNum}%): -₦${batteryDeduction.toLocaleString()}`);
  } else if (batNum < 85) {
    const wearDeduction = Math.round(valuation * 0.05);
    valuation = Math.max(30000, valuation - wearDeduction);
    itemizedDeductions.push(`Moderate Battery Wear (${batNum}%): -₦${wearDeduction.toLocaleString()}`);
  }

  // 5. Physical Triage Deductions
  if (conditionTriage.screenGlass === true || conditionTriage.powerAndScreen === false) {
    const screenDeduction = Math.round(valuation * 0.20);
    valuation = Math.max(30000, valuation - screenDeduction);
    itemizedDeductions.push(`Screen Glass / Display Defect: -₦${screenDeduction.toLocaleString()}`);
  }

  if (conditionTriage.bodyAndHousing === true) {
    const bodyDeduction = Math.round(valuation * 0.08);
    valuation = Math.max(30000, valuation - bodyDeduction);
    itemizedDeductions.push(`Body / Frame Scratches & Dents: -₦${bodyDeduction.toLocaleString()}`);
  }

  if (conditionTriage.hardwareFunctionality === false || conditionTriage.faceIdFault === true) {
    const hwDeduction = 35000;
    valuation = Math.max(30000, valuation - hwDeduction);
    itemizedDeductions.push(`Biometrics / Camera Fault: -₦${hwDeduction.toLocaleString()}`);
  }

  // 6. Repair History
  const repStr = String(repairHistory || '').toLowerCase();
  if (repStr.includes('screen replaced')) {
    const repDeduction = Math.round(valuation * 0.12);
    valuation = Math.max(30000, valuation - repDeduction);
    itemizedDeductions.push(`Aftermarket / Replaced Screen: -₦${repDeduction.toLocaleString()}`);
  } else if (repStr.includes('multiple parts')) {
    const repDeduction = Math.round(valuation * 0.18);
    valuation = Math.max(30000, valuation - repDeduction);
    itemizedDeductions.push(`Multiple Repaired Components: -₦${repDeduction.toLocaleString()}`);
  }

  // 7. Inclusions Value Boost
  const incStr = String(inclusions || '').toLowerCase();
  if (incStr.includes('complete box') || incStr.includes('receipt')) {
    const boxBonus = 20000;
    valuation += boxBonus;
    itemizedBonuses.push(`Complete Box & Proof of Purchase: +₦${boxBonus.toLocaleString()}`);
  } else if (incStr.includes('original box')) {
    const boxBonus = 10000;
    valuation += boxBonus;
    itemizedBonuses.push(`Original Box Included: +₦${boxBonus.toLocaleString()}`);
  }

  // Final rounded figures
  const finalTradeIn = Math.round(valuation / 5000) * 5000;
  // Retail / Outright Cash Price is typically 12% - 18% higher than trade-in allowance
  const outrightCashPrice = Math.round((finalTradeIn * 1.15) / 5000) * 5000;
  const cashOutrightPrice = outrightCashPrice;

  const minRange = Math.round((finalTradeIn * 0.94) / 5000) * 5000;
  const maxRange = Math.round((finalTradeIn * 1.06) / 5000) * 5000;

  return {
    source: 'algorithmic',
    modelMatched: baselineInfo.matchedKey,
    matchConfidence: baselineInfo.confidence,
    brand,
    model,
    storage: effectiveStorage,
    tradeInCredit: finalTradeIn,
    tradeInCreditFormatted: '₦' + finalTradeIn.toLocaleString(),
    cashOutrightPrice,
    cashOutrightPriceFormatted: '₦' + outrightCashPrice.toLocaleString(),
    range: {
      low: minRange,
      high: maxRange,
      formatted: `₦${minRange.toLocaleString()} - ₦${maxRange.toLocaleString()}`
    },
    deductions: itemizedDeductions,
    bonuses: itemizedBonuses,
    marketInsight: `Current benchmark in Nigerian trading hubs (Computer Village & Banex) for clean ${brand} ${model} (${effectiveStorage}) is ~₦${outrightCashPrice.toLocaleString()}. Recommended dealer trade-in allowance is ₦${finalTradeIn.toLocaleString()}.`
  };
}

/**
 * Calculates top-up difference between a target listing and user's trade-in phone.
 */
function calculateTopUpDifference(targetPhone = {}, swapperPhone = {}) {
  const targetVal = Number(targetPhone.cashOutrightPrice || targetPhone.marketValue || targetPhone.price || 0) 
    || calculateAlgorithmicValuation(targetPhone).cashOutrightPrice;

  const swapperValuation = calculateAlgorithmicValuation(swapperPhone);
  const swapperCredit = swapperValuation.tradeInCredit;

  const diff = targetVal - swapperCredit;
  let estTopUp = 0;
  let isCashBackOrStraight = false;
  let cashDifference = 0;
  let topUpLabel = '';

  if (diff <= 0) {
    estTopUp = 0;
    isCashBackOrStraight = true;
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
    targetValue: targetVal,
    targetValueFormatted: '₦' + targetVal.toLocaleString(),
    userTradeInCredit: swapperCredit,
    userTradeInCreditFormatted: '₦' + swapperCredit.toLocaleString(),
    estTopUp,
    estTopUpFormatted: estTopUp === 0 ? '₦0 (Direct Swap)' : '+₦' + estTopUp.toLocaleString(),
    estRangeFormatted: estTopUp === 0 ? 'Direct Swap' : `₦${minRange.toLocaleString()} - ₦${maxRange.toLocaleString()}`,
    isStraightSwapOrPayout: isCashBackOrStraight,
    cashDifference,
    topUpLabel,
    swapperValuation
  };
}

/**
 * Calls Gemini AI to evaluate a smartphone with real-time reasoning and current market context.
 * Falls back transparently to algorithmic evaluation if Gemini API is unconfigured or fails.
 */
async function evaluatePhoneWithAI(specs = {}) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return calculateAlgorithmicValuation(specs);
  }

  const prompt = `You are the lead smartphone market appraiser for Nigeria's largest electronics trading hubs (Lagos Computer Village, Ikeja; Abuja Banex Plaza; Port Harcourt Garrison).
Evaluate this phone's current Nigerian Naira (NGN) trade-in value and outright retail cash price:
- Brand: ${specs.brand || 'Apple'}
- Model: ${specs.model || 'iPhone 13'}
- Storage: ${specs.storageCapacity || specs.storage || '128GB'}
- Cosmetic Condition: ${specs.conditionGrade || specs.condition || 'Grade A - Pristine'}
- Battery Health: ${specs.batteryHealth || '90%'}
- Carrier / SIM Lock Status: ${specs.carrierLock || 'Factory Unlocked'} (Important: JV / Chip / R-SIM phones sell at 20-25% discount in Nigeria)
- Repair History: ${specs.repairHistory || 'All Original (Never Repaired)'}
- Inclusions: ${specs.inclusions || 'Device Only'}
- Physical Defects: Screen Glass: ${specs.conditionTriage?.screenGlass ? 'Cracked/Defective' : 'Clean'}, Body: ${specs.conditionTriage?.bodyAndHousing ? 'Dented/Scratched' : 'Clean'}, Biometrics: ${specs.conditionTriage?.hardwareFunctionality === false ? 'Faulty' : 'Working'}.

Return ONLY valid JSON matching this exact structure:
{
  "tradeInCredit": number,
  "cashOutrightPrice": number,
  "priceRangeLow": number,
  "priceRangeHigh": number,
  "marketInsight": "string explaining current demand and valuation in Nigeria",
  "deductions": ["string listing deductions if any"],
  "bonuses": ["string listing bonuses if any"]
}`;

  const candidateModels = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-flash-latest'];

  for (const model of candidateModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    try {
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json'
          }
        }),
        signal: controller.signal
      });
      clearTimeout(timer);

      if (!response.ok) {
        continue;
      }

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;

      const cleanText = rawText.replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanText);

      if (parsed.tradeInCredit && parsed.cashOutrightPrice) {
        const credit = Math.round(Number(parsed.tradeInCredit) / 5000) * 5000;
        const outright = Math.round(Number(parsed.cashOutrightPrice) / 5000) * 5000;
        const low = Math.round(Number(parsed.priceRangeLow || credit * 0.94) / 5000) * 5000;
        const high = Math.round(Number(parsed.priceRangeHigh || credit * 1.06) / 5000) * 5000;

        return {
          source: 'gemini_ai',
          modelUsed: model,
          brand: specs.brand,
          model: specs.model,
          storage: specs.storageCapacity || specs.storage || '128GB',
          tradeInCredit: credit,
          tradeInCreditFormatted: '₦' + credit.toLocaleString(),
          cashOutrightPrice: outright,
          cashOutrightPriceFormatted: '₦' + outright.toLocaleString(),
          range: {
            low,
            high,
            formatted: `₦${low.toLocaleString()} - ₦${high.toLocaleString()}`
          },
          deductions: parsed.deductions || [],
          bonuses: parsed.bonuses || [],
          marketInsight: parsed.marketInsight || 'AI evaluated based on live Nigerian smartphone market index.'
        };
      }
    } catch (err) {
      clearTimeout(timer);
      // Try next model or fall back
    }
  }

  // Fallback to high-precision algorithmic engine
  return calculateAlgorithmicValuation(specs);
}

module.exports = {
  TRADE_IN_BASELINES,
  STORAGE_MULTIPLIERS,
  CONDITION_MULTIPLIERS,
  CARRIER_MULTIPLIERS,
  normalizeModelKey,
  findBaselinePrice,
  calculateAlgorithmicValuation,
  calculateTopUpDifference,
  evaluatePhoneWithAI
};
