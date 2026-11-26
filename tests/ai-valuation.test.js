// tests/ai-valuation.test.js
const {
  TRADE_IN_BASELINES,
  normalizeModelKey,
  findBaselinePrice,
  calculateAlgorithmicValuation,
  calculateTopUpDifference
} = require('../services/ai-valuation-service');

describe('AI & Algorithmic Phone Valuation Engine', () => {
  describe('Model Normalization and Lookup', () => {
    test('normalizes complex model names without duplicate brand prefixes', () => {
      expect(normalizeModelKey('Apple', 'Apple iPhone 15 Pro Max')).toBe('iphone 15 pro max');
      expect(normalizeModelKey('Samsung', 'Samsung Galaxy S24 Ultra 5G')).toBe('galaxy s24 ultra');
      expect(normalizeModelKey('Google Pixel', 'Pixel 9 Pro (256GB)')).toBe('pixel 9 pro');
    });

    test('exact match works for modern flagship models', () => {
      const match16 = findBaselinePrice('Apple', 'iPhone 16 Pro Max');
      expect(match16.matchedKey).toBe('iphone 16 pro max');
      expect(match16.basePrice).toBeGreaterThan(1500000);

      const matchS24 = findBaselinePrice('Samsung', 'Galaxy S24 Ultra');
      expect(matchS24.matchedKey).toBe('galaxy s24 ultra');
      expect(matchS24.basePrice).toBeGreaterThan(1000000);

      const matchPixel = findBaselinePrice('Google Pixel', 'Pixel 9 Pro');
      expect(matchPixel.matchedKey).toBe('pixel 9 pro');
      expect(matchPixel.basePrice).toBeGreaterThan(900000);
    });

    test('longer specific keys match before shorter substrings', () => {
      // iPhone 16 Pro Max must NEVER match iPhone 16
      const pMax = findBaselinePrice('Apple', 'iPhone 16 Pro Max');
      expect(pMax.matchedKey).toBe('iphone 16 pro max');

      const pPro = findBaselinePrice('Apple', 'iPhone 16 Pro');
      expect(pPro.matchedKey).toBe('iphone 16 pro');

      const pBase = findBaselinePrice('Apple', 'iPhone 16');
      expect(pBase.matchedKey).toBe('iphone 16');
    });
  });

  describe('Valuation Calculation Multipliers', () => {
    test('calculates accurate trade-in credit for clean iPhone 14 Pro Max', () => {
      const res = calculateAlgorithmicValuation({
        brand: 'Apple',
        model: 'iPhone 14 Pro Max',
        storage: '128GB',
        conditionGrade: 'Grade A - Pristine',
        carrierLock: 'Factory Unlocked',
        batteryHealth: 92
      });

      expect(res.tradeInCredit).toBeGreaterThan(900000);
      expect(res.cashOutrightPrice).toBeGreaterThan(res.tradeInCredit);
      expect(res.range.low).toBeLessThan(res.tradeInCredit);
      expect(res.range.high).toBeGreaterThan(res.tradeInCredit);
    });

    test('applies appropriate discount for Chip / JV Unlocked devices', () => {
      const factoryUnlocked = calculateAlgorithmicValuation({
        brand: 'Apple',
        model: 'iPhone 13',
        storage: '128GB',
        carrierLock: 'Factory Unlocked'
      });

      const jvUnlocked = calculateAlgorithmicValuation({
        brand: 'Apple',
        model: 'iPhone 13',
        storage: '128GB',
        carrierLock: 'Chip / JV Unlocked'
      });

      expect(jvUnlocked.tradeInCredit).toBeLessThan(factoryUnlocked.tradeInCredit);
      expect(jvUnlocked.tradeInCredit).toBe(Math.round((factoryUnlocked.tradeInCredit * 0.78) / 5000) * 5000);
    });

    test('applies battery deduction when health is under 80%', () => {
      const healthy = calculateAlgorithmicValuation({
        brand: 'Apple',
        model: 'iPhone 12',
        batteryHealth: 90
      });

      const degraded = calculateAlgorithmicValuation({
        brand: 'Apple',
        model: 'iPhone 12',
        batteryHealth: 76
      });

      expect(degraded.tradeInCredit).toBeLessThan(healthy.tradeInCredit);
      expect(degraded.deductions.some(d => d.includes('Battery Service'))).toBe(true);
    });

    test('applies defect deduction for broken screen glass', () => {
      const clean = calculateAlgorithmicValuation({
        brand: 'Samsung',
        model: 'Galaxy S23',
        conditionTriage: { screenGlass: false }
      });

      const cracked = calculateAlgorithmicValuation({
        brand: 'Samsung',
        model: 'Galaxy S23',
        conditionTriage: { screenGlass: true }
      });

      expect(cracked.tradeInCredit).toBeLessThan(clean.tradeInCredit);
      expect(cracked.deductions.some(d => d.includes('Screen Glass'))).toBe(true);
    });
  });

  describe('Top-Up Difference Calculation', () => {
    test('calculates correct positive top-up when upgrading', () => {
      const targetPhone = {
        brand: 'Apple',
        model: 'iPhone 15 Pro',
        cashOutrightPrice: 1380000
      };
      const swapperPhone = {
        brand: 'Apple',
        model: 'iPhone 13',
        storage: '128GB'
      };

      const topup = calculateTopUpDifference(targetPhone, swapperPhone);
      expect(topup.estTopUp).toBeGreaterThan(500000);
      expect(topup.isStraightSwapOrPayout).toBe(false);
      expect(topup.topUpLabel).toContain('Top-Up');
    });

    test('calculates ₦0 top-up and cash difference when downgrading', () => {
      const targetPhone = {
        brand: 'Apple',
        model: 'iPhone 12',
        cashOutrightPrice: 420000
      };
      const swapperPhone = {
        brand: 'Apple',
        model: 'iPhone 15 Pro',
        storage: '128GB'
      };

      const topup = calculateTopUpDifference(targetPhone, swapperPhone);
      expect(topup.estTopUp).toBe(0);
      expect(topup.isStraightSwapOrPayout).toBe(true);
      expect(topup.cashDifference).toBeGreaterThan(0);
      expect(topup.topUpLabel).toContain('Direct Swap');
    });
  });
});
