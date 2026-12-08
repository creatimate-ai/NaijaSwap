// js/ai-valuation.js
// Client-side AI Valuation & Smart Top-Up Assistant for NigerSwap
import { NaijaSwapData } from './dashboard-data.js';
import { API_BASE_URL } from './backend-api.js';

function canReachValuationApi() {
  if (typeof window === 'undefined') return false;
  if (API_BASE_URL) return true;
  return !window.Capacitor?.isNativePlatform?.();
}

/**
 * Evaluates a smartphone with Gemini AI on the backend, falling back to local algorithmic valuation.
 */
export async function evaluateDeviceWithAI(deviceData = {}) {
  if (canReachValuationApi()) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/evaluate-phone`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(deviceData)
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok && json.data) {
          return json.data;
        }
      }
    } catch (err) {
      console.warn('[AI Valuation Client] Backend AI fetch failed, using local algorithmic engine:', err);
    }
  }

  // Fallback to local deterministic valuation
  const calc = NaijaSwapData.calculateTopUp(null, deviceData);
  const tradeIn = calc.userTradeInCredit || 0;
  const outright = Math.round((tradeIn * 1.15) / 5000) * 5000;
  return {
    source: 'algorithmic',
    tradeInCredit: tradeIn,
    tradeInCreditFormatted: '₦' + tradeIn.toLocaleString(),
    cashOutrightPrice: outright,
    cashOutrightPriceFormatted: '₦' + outright.toLocaleString(),
    range: {
      low: Math.round((tradeIn * 0.94) / 5000) * 5000,
      high: Math.round((tradeIn * 1.06) / 5000) * 5000,
      formatted: `₦${(Math.round((tradeIn * 0.94) / 5000) * 5000).toLocaleString()} - ₦${(Math.round((tradeIn * 1.06) / 5000) * 5000).toLocaleString()}`
    },
    deductions: calc.deductionsApplied || [],
    bonuses: [],
    marketInsight: `Estimated fair market trade-in credit based on current Nigerian secondary market index.`
  };
}

/**
 * Evaluates top-up difference between a target listing and user device.
 */
export async function evaluateTopUpWithAI(targetListing, swapperDevice) {
  if (canReachValuationApi()) {
    try {
      const res = await fetch(`${API_BASE_URL}/api/ai/evaluate-topup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetPhone: targetListing, swapperPhone: swapperDevice })
      });
      if (res.ok) {
        const json = await res.json();
        if (json && json.ok && json.data) {
          return json.data;
        }
      }
    } catch (err) {
      console.warn('[AI Top-Up Client] Backend evaluation failed, using local engine:', err);
    }
  }

  return NaijaSwapData.calculateTopUp(targetListing?.id, swapperDevice);
}
