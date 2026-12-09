const fs = require('fs');
const path = require('path');

const rootDir = path.join(__dirname, '..');
const onboardingSource = fs.readFileSync(path.join(rootDir, 'js', 'onboarding.js'), 'utf8');
const listingSource = fs.readFileSync(path.join(rootDir, 'dealer-listings.html'), 'utf8');

describe('Dealer listing price and location forms', () => {
  it('offers city suggestions for every state and accepts custom city text', () => {
    const cityMapMatch = onboardingSource.match(/export const NIGERIAN_STATES_CITIES = (\{[\s\S]*?\n\});/);
    expect(cityMapMatch).not.toBeNull();

    const citiesByState = Function(`return (${cityMapMatch[1]});`)();
    expect(Object.keys(citiesByState)).toHaveLength(37);
    Object.values(citiesByState).forEach((cities) => {
      expect(cities.length).toBeGreaterThanOrEqual(8);
    });

    expect(onboardingSource).toContain('id="obDealerCity" list="obDealerCityOptions"');
    expect(onboardingSource).toContain('<datalist id="obDealerCityOptions"></datalist>');
    expect(onboardingSource).toContain('selectCity.value = selectedCity;');
  });

  it('prefills the AI suggestion while preserving a dealer-entered price', () => {
    expect(listingSource).toContain('Your Cash Price (₦)');
    expect(listingSource).toContain('if (dealerPrice && !dealerPriceEdited) dealerPrice.value = suggestedCash;');
    expect(listingSource).toContain("dealerPrice?.addEventListener('input', () => {");
    expect(listingSource).toContain('dealerPriceEdited = true;');
    expect(listingSource).toContain('cashOutrightPrice: price');
    expect(listingSource).toContain('marketValue: price');
  });

  it('keeps listing to three steps and displays the saved shop address', () => {
    expect(listingSource).toContain('const TOTAL_WIZARD_STEPS = 3;');
    expect(listingSource).toContain('id="dealerShopAddressDisplay"');
    expect(listingSource).not.toContain('id="dealerLocation"');
    expect(listingSource).not.toMatch(/Quick Publish/i);
  });

  it('keeps biometric status visible and leaves unconfirmed checks untested', () => {
    expect(listingSource).toContain('id="dealerBiometricStatus"');
    expect(listingSource).toContain('const biometricStatus = dealerBiometricStatus?.value || \'Not Tested\';');
    expect(listingSource).toContain('tests[key] = preserveExistingChecks && previousStatus');
    expect(listingSource).toContain(': \'Not Tested\';');
    expect(listingSource).toContain('const batteryHealth = batteryHealthInput ? Number(batteryHealthInput) : null;');
  });
});
