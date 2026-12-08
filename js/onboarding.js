/**
 * NaijaSwap - User Onboarding & Activation Controller
 * Handles first-time setup wizards, location hub selection, device trade-in preview,
 * and interactive "Getting Started" dashboard checklists for Swappers and Dealers.
 */

import { auth, db, doc, getDoc, setDoc, updateProfile } from './firebase-config.js';
import { NaijaSwapData, BRANDS_AND_MODELS } from './dashboard-data.js';
import { setButtonLoading } from './auth.js';
import { getStoredProfile } from './profile.js';

const ONBOARDING_VERSION = 'v2';
const KEY_PREFIX_DONE = `naijaswap_onboarded_${ONBOARDING_VERSION}_`;
const KEY_PREFIX_LEGACY = 'naijaswap_onboarded_';
const KEY_PREFIX_DISMISSED = `naijaswap_checklist_dismissed_`;

// Popular Nigerian smartphone trading hubs
export const TRADING_HUBS = [
  { id: 'Ikeja, Lagos', label: 'Lagos — Ikeja (Computer Village / Otigba)', state: 'Lagos' },
  { id: 'Lekki, Lagos', label: 'Lagos — Lekki & Victoria Island / Ajah', state: 'Lagos' },
  { id: 'Abuja', label: 'Abuja — Banex Plaza & Wuse 2 / Emab', state: 'Abuja' },
  { id: 'Port Harcourt', label: 'Port Harcourt — Garrison & Aba Road', state: 'Rivers' },
  { id: 'Other', label: 'Other Locations across Nigeria', state: 'Other' }
];

export const NIGERIAN_STATES_CITIES = {
  'Abia': ['Aba', 'Umuahia', 'Ohafia', 'Arochukwu', 'Bende', 'Isiala Ngwa', 'Osisioma', 'Uzuakoli'],
  'Adamawa': ['Yola', 'Mubi', 'Jimeta', 'Numan', 'Ganye', 'Gombi', 'Michika', 'Hong', 'Maiha', 'Fufore'],
  'Akwa Ibom': ['Uyo', 'Eket', 'Ikot Ekpene', 'Oron', 'Abak', 'Etinan', 'Ikot Abasi', 'Itu', 'Essien Udim'],
  'Anambra': ['Awka', 'Onitsha', 'Nnewi', 'Ekwulobia', 'Ihiala', 'Aguata', 'Nkpor', 'Ogidi', 'Obosi'],
  'Bauchi': ['Bauchi', 'Azare', 'Misau', 'Jama’are', 'Katagum', 'Ningi', 'Dass', 'Tafawa Balewa'],
  'Bayelsa': ['Yenagoa', 'Brass', 'Ogbia', 'Nembe', 'Oporoma', 'Sagbama', 'Twon-Brass', 'Amassoma'],
  'Benue': ['Makurdi', 'Gboko', 'Otukpo', 'Katsina-Ala', 'Tarka', 'Vandeikya', 'Adikpo', 'Aliade', 'Obi'],
  'Borno': ['Maiduguri', 'Biu', 'Dikwa', 'Bama', 'Gwoza', 'Monguno', 'Damboa', 'Askira'],
  'Cross River': ['Calabar', 'Ikom', 'Ogoja', 'Ugep', 'Obudu', 'Akpabuyo', 'Akamkpa', 'Obubra', 'Odukpani'],
  'Delta': ['Asaba', 'Warri', 'Ughelli', 'Sapele', 'Effurun', 'Agbor', 'Abraka', 'Kwale', 'Oleh', 'Ogwashi-Uku'],
  'Ebonyi': ['Abakaliki', 'Afikpo', 'Onueke', 'Ezza', 'Ishieke', 'Onicha', 'Edda', 'Ivo'],
  'Edo': ['Benin City', 'Uromi', 'Auchi', 'Ekpoma', 'Igarra', 'Irrua', 'Sabongida-Ora', 'Ubiaja', 'Fugar'],
  'Ekiti': ['Ado-Ekiti', 'Ikere-Ekiti', 'Ilawe-Ekiti', 'Ijero-Ekiti', 'Oye-Ekiti', 'Emure-Ekiti', 'Aramoko-Ekiti', 'Ikole-Ekiti'],
  'Enugu': ['Enugu', 'Nsukka', 'Oji River', 'Agbani', 'Udi', 'Awgu', 'Nkanu', 'Ezeagu', 'Obollo-Afor'],
  'FCT - Abuja': ['Abuja Central', 'Gwarinpa', 'Wuse', 'Maitama', 'Garki', 'Kubwa', 'Lugbe', 'Utako', 'Jabi', 'Asokoro', 'Gwagwalada', 'Kuje', 'Bwari', 'Nyanya', 'Karu'],
  'Gombe': ['Gombe', 'Dukku', 'Kumo', 'Billiri', 'Deba', 'Bajoga', 'Kaltungo', 'Pindiga'],
  'Imo': ['Owerri', 'Orlu', 'Okigwe', 'Mbaise', 'Oguta', 'Nkwerre', 'Mbano', 'Isu', 'Ehime Mbano'],
  'Jigawa': ['Dutse', 'Hadejia', 'Kazaure', 'Gumel', 'Ringim', 'Birnin Kudu', 'Sule Tankarkar', 'Gwaram'],
  'Kaduna': ['Kaduna', 'Zaria', 'Kafanchan', 'Kaduna North', 'Kakuri', 'Saminaka', 'Kachia', 'Birnin Gwari', 'Makarfi', 'Zonkwa'],
  'Kano': ['Kano', 'Wudil', 'Gwarzo', 'Bichi', 'Rano', 'Karaye', 'Gaya', 'Dawakin Kudu', 'Fagge', 'Kumbotso'],
  'Katsina': ['Katsina', 'Daura', 'Funtua', 'Malumfashi', 'Dutsin-Ma', 'Kankia', 'Jibia', 'Faskari', 'Kafur'],
  'Kebbi': ['Birnin Kebbi', 'Argungu', 'Yauri', 'Zuru', 'Koko', 'Jega', 'Bunza', 'Dakingari', 'Gwandu'],
  'Kogi': ['Lokoja', 'Okene', 'Kabba', 'Idah', 'Ankpa', 'Anyigba', 'Ajaokuta', 'Dekina', 'Iya-Gbede', 'Isanlu'],
  'Kwara': ['Ilorin', 'Offa', 'Jebba', 'Lafiagi', 'Pategi', 'Omu-Aran', 'Kaiama', 'Share', 'Oro'],
  'Lagos': ['Ikeja', 'Computer Village', 'Lekki', 'Victoria Island', 'Yaba', 'Surulere', 'Ikorodu', 'Ajah', 'Festac', 'Epe', 'Badagry', 'Agege', 'Alimosho', 'Apapa', 'Ojota', 'Mushin', 'Maryland', 'Ikoyi', 'Ojo', 'Lagos Island'],
  'Nasarawa': ['Lafia', 'Karu', 'Keffi', 'Akwanga', 'Nasarawa', 'Kokona', 'Doma', 'Toto', 'Mararaba'],
  'Niger': ['Minna', 'Bida', 'Suleja', 'Kontagora', 'Lapai', 'Mokwa', 'New Bussa', 'Kagara', 'Agaie', 'Paiko'],
  'Ogun': ['Abeokuta', 'Ijebu Ode', 'Sagamu', 'Ota', 'Ilaro', 'Ayetoro', 'Owode', 'Ijebu Igbo', 'Ifo', 'Agbara', 'Sango-Ota'],
  'Ondo': ['Akure', 'Ondo Town', 'Owo', 'Ikare-Akoko', 'Okitipupa', 'Ore', 'Idanre', 'Igbokoda', 'Akungba-Akoko', 'Ile-Oluji'],
  'Osun': ['Osogbo', 'Ife', 'Ilesa', 'Ede', 'Iwo', 'Ikirun', 'Ila', 'Ejigbo', 'Ipetumodu', 'Gbongan'],
  'Oyo': ['Ibadan', 'Ogbomoso', 'Oyo Town', 'Iseyin', 'Saki', 'Eruwa', 'Igboho', 'Kishi', 'Otu', 'Lalupon'],
  'Plateau': ['Jos', 'Bukuru', 'Pankshin', 'Shendam', 'Vom', 'Mangu', 'Barkin Ladi', 'Langtang', 'Riyom', 'Bassa'],
  'Rivers': ['Port Harcourt', 'Garrison', 'Obio-Akpor', 'Bonny', 'Eleme', 'Okrika', 'Ahoada', 'Degema', 'Omoku', 'Oyigbo', 'Tai'],
  'Sokoto': ['Sokoto', 'Bodinga', 'Tambuwal', 'Gwadabawa', 'Illela', 'Wurno', 'Kware', 'Goronyo', 'Rabah'],
  'Taraba': ['Jalingo', 'Wukari', 'Bali', 'Takum', 'Gembu', 'Zing', 'Serti', 'Gassol', 'Ibi'],
  'Yobe': ['Damaturu', 'Gashua', 'Potiskum', 'Nguru', 'Geidam', 'Buni Yadi', 'Fika', 'Bade', 'Yusufari'],
  'Zamfara': ['Gusau', 'Kaura Namoda', 'Talata Mafara', 'Anka', 'Bungudu', 'Maru', 'Tsafe', 'Zurmi', 'Shinkafi']
};

export function getOnboardingStatus(uid) {
  if (!uid) return false;
  return (
    localStorage.getItem(KEY_PREFIX_DONE + uid) === 'true' ||
    localStorage.getItem(KEY_PREFIX_LEGACY + uid) === 'true' ||
    localStorage.getItem(`naijaswap_onboarded_v1_${uid}`) === 'true'
  );
}

export function setOnboardingStatus(uid, isDone = true) {
  if (!uid) return;
  const val = isDone ? 'true' : 'false';
  localStorage.setItem(KEY_PREFIX_DONE + uid, val);
  localStorage.setItem(KEY_PREFIX_LEGACY + uid, val);
  sessionStorage.removeItem('naijaswap_first_signup');
}

/**
 * Main Entry Point: Checks if onboarding should be triggered on the current dashboard.
 */
export async function initOnboarding(user, role = 'customer') {
  if (!user || !user.uid) return;
  const uid = user.uid;

  const isDealer = role === 'dealer'
    || localStorage.getItem('naijaswap_role_' + uid) === 'dealer'
    || localStorage.getItem('naijaswap_last_role') === 'dealer'
    || Boolean(localStorage.getItem('naijaswap_shop_' + uid));

  const hasOnboarded = getOnboardingStatus(uid);
  const hasSurvey = Boolean(localStorage.getItem('naijaswap_survey_' + uid));

  // If already marked completed in local storage AND survey answered, do not show
  if (hasOnboarded && hasSurvey) {
    sessionStorage.removeItem('naijaswap_first_signup');
    return;
  }

  const localProfile = getStoredProfile(uid);
  let hasBasicInfo = false;

  // 2. Check if user already has necessary contact details stored locally
  if (isDealer) {
    const cachedShop = localStorage.getItem('naijaswap_shop_' + uid) || localProfile.businessName || localProfile.storeName;
    const cachedPhone = localStorage.getItem('naijaswap_dealer_phone_' + uid) || localStorage.getItem('naijaswap_phone_' + uid) || localProfile.phone;
    if (cachedShop && cachedPhone) {
      hasBasicInfo = true;
    }
  } else {
    const cachedName = user.displayName || localProfile.displayName || localProfile.name;
    const cachedPhone = user.phoneNumber || localStorage.getItem('naijaswap_user_whatsapp_' + uid) || localStorage.getItem('naijaswap_phone_' + uid) || localProfile.phone;
    if (cachedName && cachedPhone) {
      hasBasicInfo = true;
    }
  }

  // 3. Check remote Firestore for existing onboarding completion and survey
  try {
    const [userSnapRes, dealerSnapRes, profileSnapRes] = await Promise.allSettled([
      getDoc(doc(db, 'users', uid)),
      getDoc(doc(db, 'dealers', uid)),
      getDoc(doc(db, 'dealerProfiles', uid))
    ]);

    const uData = userSnapRes.status === 'fulfilled' && userSnapRes.value?.exists() ? userSnapRes.value.data() : null;
    const dData = dealerSnapRes.status === 'fulfilled' && dealerSnapRes.value?.exists() ? dealerSnapRes.value.data() : null;
    const pData = profileSnapRes.status === 'fulfilled' && profileSnapRes.value?.exists() ? profileSnapRes.value.data() : null;

    const remoteSurvey = uData?.onboardingSurvey || uData?.referralSource || dData?.onboardingSurvey || pData?.onboardingSurvey;
    if (remoteSurvey) {
      localStorage.setItem('naijaswap_survey_' + uid, typeof remoteSurvey === 'object' ? JSON.stringify(remoteSurvey) : JSON.stringify({ hearAboutUs: remoteSurvey }));
      if (uData?.onboardingCompleted || dData?.onboardingCompleted) {
        setOnboardingStatus(uid, true);
        sessionStorage.removeItem('naijaswap_first_signup');
        return;
      }
    }

    if (uData?.onboardingCompleted || dData?.onboardingCompleted) {
      if (remoteSurvey) {
        setOnboardingStatus(uid, true);
        return;
      }
      // Basic profile completed but survey missing -> open directly to survey step
      setTimeout(() => {
        openOnboardingModal(user, isDealer ? 'dealer' : 'customer', 3);
      }, 450);
      return;
    }

    if (isDealer) {
      const shop = uData?.shopName || uData?.storeName || uData?.businessName || dData?.shopName || dData?.storeName || pData?.storeName;
      const phone = uData?.phoneNumber || dData?.phoneNumber || dData?.hotline || pData?.phoneNumber;
      if (shop && phone) {
        if (shop) localStorage.setItem('naijaswap_shop_' + uid, shop);
        if (phone) {
          localStorage.setItem('naijaswap_dealer_phone_' + uid, phone);
          localStorage.setItem('naijaswap_phone_' + uid, phone);
        }
        hasBasicInfo = true;
      }
    } else {
      const name = uData?.displayName || user.displayName;
      const phone = uData?.phoneNumber || user.phoneNumber;
      if (name && phone) {
        if (phone) {
          localStorage.setItem('naijaswap_user_whatsapp_' + uid, phone);
          localStorage.setItem('naijaswap_phone_' + uid, phone);
        }
        hasBasicInfo = true;
      }
    }
  } catch (err) {
    console.warn('[NaijaSwap Onboarding] Remote check note:', err?.message || err);
  }

  // Open wizard: if contact info is already present, open directly to survey step 3
  const startStep = hasBasicInfo ? 3 : 1;
  setTimeout(() => {
    openOnboardingModal(user, isDealer ? 'dealer' : 'customer', startStep);
  }, 450);
}

/**
 * Open the Onboarding Modal (can also be called manually via menu)
 */
export function openOnboardingModal(user, role = 'customer', startStep = 1) {
  let modal = document.getElementById('naijaswapOnboardingModal');
  if (!modal) {
    modal = createOnboardingModalDOM(role);
    document.body.appendChild(modal);
  } else {
    // Re-render contents to match current user/role
    modal.replaceWith(createOnboardingModalDOM(role));
    modal = document.getElementById('naijaswapOnboardingModal');
  }

  setupOnboardingWizardLogic(modal, user, role, startStep);

  // Trigger modal display
  requestAnimationFrame(() => {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  });
}

export function closeOnboardingModal() {
  const modal = document.getElementById('naijaswapOnboardingModal');
  if (modal) {
    modal.classList.remove('active');
    document.body.style.overflow = '';
  }
}

/**
 * Generate Modal DOM Structure
 */
function createOnboardingModalDOM(role = 'customer') {
  const modal = document.createElement('div');
  modal.id = 'naijaswapOnboardingModal';
  modal.className = 'onboarding-modal-overlay';
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', role === 'dealer' ? 'Partner Store Onboarding' : 'Welcome to NaijaSwap');

  const isDealer = role === 'dealer';

  modal.innerHTML = `
    <div class="onboarding-modal-card">
      <!-- Glow Elements -->
      <div class="onboarding-glow"></div>

      <!-- Header with steps & close -->
      <div class="onboarding-header">
        <div class="onboarding-steps-indicator" id="onboardingStepDots">
          <span class="step-dot active" data-step="1">1</span>
          <span class="step-line"></span>
          <span class="step-dot" data-step="2">2</span>
          <span class="step-line"></span>
          <span class="step-dot" data-step="3">3</span>
          <span class="step-line"></span>
          <span class="step-dot" data-step="4">4</span>
          ${isDealer ? `
          <span class="step-line"></span>
          <span class="step-dot" data-step="5">5</span>
          ` : ''}
        </div>
        <button type="button" class="onboarding-close-btn" id="closeOnboardingBtn" aria-label="Close guide">&times;</button>
      </div>

      <!-- Step Panels Container -->
      <div class="onboarding-body" id="onboardingStepsContainer">
        ${isDealer ? getDealerStepsHTML() : getSwapperStepsHTML()}
      </div>
    </div>
  `;

  return modal;
}

/**
 * HTML Templates for Swapper Steps
 */
function getSwapperStepsHTML() {
  return `
    <!-- STEP 1: WELCOME & TRUST PROMISE -->
    <div class="onboarding-step-panel active" data-step="1">
      <div class="onboarding-badge">🇳🇬 Nigeria's Verified Smartphone Exchange</div>
      <h2 class="onboarding-title">Welcome to <span class="brand-text">Naija<span>Swap</span></span></h2>
      <p class="onboarding-subtitle">Upgrade your iPhone or Samsung Galaxy safely with verified stores across Nigeria without fear of scams or unfair valuations.</p>

      <div class="onboarding-features-list">
        <div class="feature-item">
          <div class="feature-icon icon-emerald">🏬</div>
          <div class="feature-text">
            <strong>Verified Store Partners Only</strong>
            <p>Every swap partner is vetted with physical stores and verified device inventory.</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon icon-cyan">⚖️</div>
          <div class="feature-text">
            <strong>Algorithmic Fair Valuation</strong>
            <p>No guesswork. Calculate the transparent top-up difference between your current phone and target upgrade.</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon icon-gold">🛡️</div>
          <div class="feature-text">
            <strong>Safe In-Person Inspection</strong>
            <p>Test batteries, verify IMEI & iCloud/Google lock removal, and complete the exchange safely.</p>
          </div>
        </div>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-primary" id="btnStep1Next">
          <span>Get Started (1 min)</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </button>
      </div>
    </div>

    <!-- STEP 2: NAME, WHATSAPP & LOCATION -->
    <div class="onboarding-step-panel" data-step="2">
      <div class="onboarding-badge">👤 Step 2 of 4 &bull; Profile & Contact</div>
      <h2 class="onboarding-title">Let's connect your details</h2>
      <p class="onboarding-subtitle">Provide your contact info and preferred trading location so verified stores can coordinate swap offers and appointments with you.</p>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obFullName">Your Full Name</label>
        <input type="text" class="onboarding-input" id="obFullName" placeholder="e.g. Tunde Balogun">
      </div>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obWhatsApp">WhatsApp Phone Number</label>
        <div class="onboarding-phone-wrap">
          <span class="phone-prefix">+234</span>
          <input type="tel" class="onboarding-input phone-input" id="obWhatsApp" placeholder="801 234 5678" maxlength="11">
        </div>
        <span class="onboarding-hint">Used strictly for swap trade updates and store appointment confirmations.</span>
      </div>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obPreferredHub">Preferred Trading Hub</label>
        <select class="onboarding-select" id="obPreferredHub">
          <option value="Computer Village, Ikeja, Lagos">Lagos — Computer Village, Ikeja</option>
          <option value="Lekki & Victoria Island, Lagos">Lagos — Lekki & Victoria Island / Ajah</option>
          <option value="Banex & Wuse 2, Abuja">Abuja — Banex Plaza & Wuse 2</option>
          <option value="Garrison, Port Harcourt">Port Harcourt — Garrison & Aba Road</option>
          <option value="Other Locations across Nigeria">Other Locations across Nigeria</option>
        </select>
        <span class="onboarding-hint">Stores near your chosen hub will be prioritized for your swaps.</span>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-secondary" id="btnStep2Back">&larr; Back</button>
        <button type="button" class="btn-onboarding-primary" id="btnStep2Next">
          <span>Save Details &amp; Continue</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </button>
      </div>
    </div>

    <!-- STEP 3: QUICK DISCOVERY & ONBOARDING SURVEY -->
    <div class="onboarding-step-panel" data-step="3">
      <div class="onboarding-badge">🎯 Step 3 of 4 &bull; Help Us Know You</div>
      <h2 class="onboarding-title">Where did you find us?</h2>
      <p class="onboarding-subtitle">Tell us how you heard about NigerSwap and what you are looking forward to doing today.</p>

      <div class="onboarding-survey-container">
        <!-- Question 1: Referral Source -->
        <div class="survey-question-block">
          <div class="survey-question-header">
            <span class="survey-question-title">
              <span>📣</span> How did you hear about NigerSwap?
            </span>
            <span class="survey-question-badge">Quick Tap</span>
          </div>
          <div class="survey-chips-grid" id="swapperHearChips">
            <div class="survey-chip active" data-group="swapperHear" data-val="Instagram">
              <span class="survey-chip-icon">📸</span>
              <span class="survey-chip-text">Instagram</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="TikTok">
              <span class="survey-chip-icon">🎵</span>
              <span class="survey-chip-text">TikTok</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="Twitter / X">
              <span class="survey-chip-icon">🐦</span>
              <span class="survey-chip-text">Twitter / X</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="Friend or Family">
              <span class="survey-chip-icon">👥</span>
              <span class="survey-chip-text">Friend / Word of mouth</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="Google Search">
              <span class="survey-chip-icon">🔍</span>
              <span class="survey-chip-text">Google Search</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="Computer Village / Shop">
              <span class="survey-chip-icon">🏬</span>
              <span class="survey-chip-text">Computer Village / Shop</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="WhatsApp Group">
              <span class="survey-chip-icon">💬</span>
              <span class="survey-chip-text">WhatsApp Group</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperHear" data-val="Other">
              <span class="survey-chip-icon">✍️</span>
              <span class="survey-chip-text">Other</span>
              <span class="survey-chip-check"></span>
            </div>
          </div>
          <div class="survey-other-wrap" id="swapperHearOtherWrap">
            <input type="text" class="onboarding-input" id="swapperHearOtherInput" placeholder="Tell us where you heard about us...">
          </div>
        </div>

        <!-- Question 2: Why Did You Sign Up? -->
        <div class="survey-question-block">
          <div class="survey-question-header">
            <span class="survey-question-title">
              <span>🎯</span> Why did you sign up to NigerSwap?
            </span>
            <span class="survey-question-badge">Primary Goal</span>
          </div>
          <div class="survey-chips-grid" id="swapperReasonChips">
            <div class="survey-chip active" data-group="swapperReason" data-val="Swap / Upgrade my phone">
              <span class="survey-chip-icon">🔄</span>
              <span class="survey-chip-text">Swap &amp; Upgrade Phone</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperReason" data-val="Sell phone for quick cash">
              <span class="survey-chip-icon">💰</span>
              <span class="survey-chip-text">Sell for Quick Cash</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperReason" data-val="Buy tested & verified phone">
              <span class="survey-chip-icon">🛒</span>
              <span class="survey-chip-text">Buy a Verified Phone</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperReason" data-val="Check swap valuation & top-up">
              <span class="survey-chip-icon">⚖️</span>
              <span class="survey-chip-text">Check Phone Value</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperReason" data-val="Browse certified deals">
              <span class="survey-chip-icon">🛡️</span>
              <span class="survey-chip-text">Browse Safe Deals</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperReason" data-val="Other">
              <span class="survey-chip-icon">✍️</span>
              <span class="survey-chip-text">Other Reason</span>
              <span class="survey-chip-check"></span>
            </div>
          </div>
          <div class="survey-other-wrap" id="swapperReasonOtherWrap">
            <input type="text" class="onboarding-input" id="swapperReasonOtherInput" placeholder="What is your main goal?">
          </div>
        </div>

        <!-- Question 3: Device Brand Interest -->
        <div class="survey-question-block">
          <div class="survey-question-header">
            <span class="survey-question-title">
              <span>📱</span> Which device are you looking to swap or upgrade?
            </span>
            <span class="survey-question-hint">Optional</span>
          </div>
          <div class="survey-chips-grid" id="swapperBrandChips">
            <div class="survey-chip active" data-group="swapperBrand" data-val="Apple iPhone">
              <span class="survey-chip-icon">🍏</span>
              <span class="survey-chip-text">Apple iPhone</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperBrand" data-val="Samsung Galaxy">
              <span class="survey-chip-icon">📱</span>
              <span class="survey-chip-text">Samsung Galaxy</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperBrand" data-val="Google Pixel">
              <span class="survey-chip-icon">🤖</span>
              <span class="survey-chip-text">Google Pixel</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="swapperBrand" data-val="Other Android">
              <span class="survey-chip-icon">📦</span>
              <span class="survey-chip-text">Other Android</span>
              <span class="survey-chip-check"></span>
            </div>
          </div>
        </div>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-secondary" id="btnStep3Back">&larr; Back</button>
        <button type="button" class="btn-onboarding-primary" id="btnStep3Next">
          <span>Submit &amp; Continue</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </button>
      </div>
    </div>

    <!-- STEP 4: ALL DETAILS SAVED & READY TO SWAP -->
    <div class="onboarding-step-panel" data-step="4">
      <div class="onboarding-badge" style="background: rgba(16, 185, 129, 0.15); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.3);">✓ Onboarding Complete</div>
      <h2 class="onboarding-title">You're all set to swap!</h2>
      <p class="onboarding-subtitle">Your details and preferences have been saved completely. Browse certified phones listed by verified dealers and submit swap proposals directly.</p>

      <div class="onboarding-choice-container" style="display: flex; flex-direction: column; gap: 14px; margin: 22px 0 24px 0;">
        <button type="button" class="launch-card-btn highlight" id="btnStep4Explore" style="background: linear-gradient(135deg, rgba(6, 182, 212, 0.15), rgba(16, 185, 129, 0.15)); border: 1px solid var(--emerald-500, #10b981);">
          <div class="launch-icon">🔍</div>
          <div class="launch-info">
            <strong>Explore Available Phones</strong>
            <span>Browse certified iPhones and Samsung devices on the marketplace</span>
          </div>
          <div class="launch-arrow">&rarr;</div>
        </button>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-secondary" id="btnStep4Done" style="flex: 1; justify-content: center;">
          <span>Done (Go to Dashboard)</span>
        </button>
      </div>
    </div>
  `;
}

/**
 * HTML Templates for Dealer Steps
 */
function getDealerStepsHTML() {
  const stateOptions = Object.keys(NIGERIAN_STATES_CITIES).map(st =>
    `<option value="${st}">${st}</option>`
  ).join('');

  return `
    <!-- STEP 1: WELCOME PARTNER STORE -->
    <div class="onboarding-step-panel active" data-step="1">
      <div class="onboarding-badge">🏬 Partner Store Onboarding</div>
      <h2 class="onboarding-title">Welcome to the <span class="brand-text">Naija<span>Swap</span></span> Dealer Hub</h2>
      <p class="onboarding-subtitle">Scale your phone business with pre-qualified buyers and verified swap trade-ins across Nigeria.</p>

      <div class="onboarding-features-list">
        <div class="feature-item">
          <div class="feature-icon icon-emerald">✅</div>
          <div class="feature-text">
            <strong>Verified Dealer Trust Badge</strong>
            <p>Stand out from informal sellers. Buyers prefer swapping with verified retail shops.</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon icon-cyan">📦</div>
          <div class="feature-text">
            <strong>Direct Inventory Inquiries</strong>
            <p>Customers submit their current devices with photos and specs directly to your store portal.</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon icon-gold">💰</div>
          <div class="feature-text">
            <strong>Guaranteed Top-Up Settlements</strong>
            <p>Agree on top-up amounts with confidence using our standardized valuation criteria.</p>
          </div>
        </div>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-primary" id="btnDealerStep1Next">
          <span>Setup Store Profile (1 min) &rarr;</span>
        </button>
      </div>
    </div>

    <!-- STEP 2: STORE LOCATION & STALL ADDRESS -->
    <div class="onboarding-step-panel" data-step="2">
      <div class="onboarding-badge">📍 Step 2 of 5 &bull; Storefront Identity</div>
      <h2 class="onboarding-title">Where is your physical shop?</h2>
      <p class="onboarding-subtitle">Swappers need to know where to bring their phones for physical testing and exchange.</p>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obDealerShopName">Shop or Business Name</label>
        <input type="text" class="onboarding-input" id="obDealerShopName" placeholder="e.g. Apex Gadgets Hub">
      </div>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obDealerState">State</label>
        <select class="onboarding-select" id="obDealerState">
          <option value="">— Select State —</option>
          ${stateOptions}
        </select>
      </div>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obDealerCity">City / Location</label>
        <input type="text" class="onboarding-input" id="obDealerCity" list="obDealerCityOptions" placeholder="Choose a suggestion or type your city" autocomplete="address-level2">
        <datalist id="obDealerCityOptions"></datalist>
        <span class="onboarding-hint">Choose a suggested location or enter your city or town if it is not listed.</span>
      </div>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obDealerAddress">Shop / Plaza Physical Address</label>
        <input type="text" class="onboarding-input" id="obDealerAddress" placeholder="e.g. Shop 14, Digital Complex, Otigba St, Computer Village">
      </div>

      <div class="onboarding-form-group">
        <label class="onboarding-label" for="obDealerWhatsApp">Official WhatsApp Hotline</label>
        <div class="onboarding-phone-wrap">
          <span class="phone-prefix">+234</span>
          <input type="tel" class="onboarding-input phone-input" id="obDealerWhatsApp" placeholder="802 345 6789" maxlength="11">
        </div>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-secondary" id="btnDealerStep2Back">&larr; Back</button>
        <button type="button" class="btn-onboarding-primary" id="btnDealerStep2Next">
          <span>Save Store Details &amp; Continue</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </button>
      </div>
    </div>

    <!-- STEP 3: STORE DISCOVERY & PARTNER SURVEY -->
    <div class="onboarding-step-panel" data-step="3">
      <div class="onboarding-badge">🎯 Step 3 of 5 &bull; Help Us Know Your Business</div>
      <h2 class="onboarding-title">How did you find us?</h2>
      <p class="onboarding-subtitle">Tell us where you heard about NigerSwap and your main business goals on our partner network.</p>

      <div class="onboarding-survey-container">
        <!-- Question 1: How Did You Hear About Us? -->
        <div class="survey-question-block">
          <div class="survey-question-header">
            <span class="survey-question-title">
              <span>📣</span> How did you hear about NigerSwap?
            </span>
            <span class="survey-question-badge">Quick Tap</span>
          </div>
          <div class="survey-chips-grid" id="dealerHearChips">
            <div class="survey-chip active" data-group="dealerHear" data-val="Instagram">
              <span class="survey-chip-icon">📸</span>
              <span class="survey-chip-text">Instagram</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="TikTok">
              <span class="survey-chip-icon">🎵</span>
              <span class="survey-chip-text">TikTok</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="Twitter / X">
              <span class="survey-chip-icon">🐦</span>
              <span class="survey-chip-text">Twitter / X</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="Computer Village / Banex">
              <span class="survey-chip-icon">🏬</span>
              <span class="survey-chip-text">Computer Village / Banex</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="Dealer Referral">
              <span class="survey-chip-icon">👥</span>
              <span class="survey-chip-text">Dealer Referral</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="Google Search">
              <span class="survey-chip-icon">🔍</span>
              <span class="survey-chip-text">Google Search</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="WhatsApp Hub">
              <span class="survey-chip-icon">💬</span>
              <span class="survey-chip-text">WhatsApp Hub</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerHear" data-val="Other">
              <span class="survey-chip-icon">✍️</span>
              <span class="survey-chip-text">Other</span>
              <span class="survey-chip-check"></span>
            </div>
          </div>
          <div class="survey-other-wrap" id="dealerHearOtherWrap">
            <input type="text" class="onboarding-input" id="dealerHearOtherInput" placeholder="Tell us where you heard about us...">
          </div>
        </div>

        <!-- Question 2: Why Did You Sign Up? -->
        <div class="survey-question-block">
          <div class="survey-question-header">
            <span class="survey-question-title">
              <span>🎯</span> What is your primary business goal?
            </span>
            <span class="survey-question-badge">Store Goal</span>
          </div>
          <div class="survey-chips-grid" id="dealerReasonChips">
            <div class="survey-chip active" data-group="dealerReason" data-val="Expand Customer Reach">
              <span class="survey-chip-icon">🏬</span>
              <span class="survey-chip-text">Expand Customer Reach</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerReason" data-val="Receive Customer Trade-ins">
              <span class="survey-chip-icon">🔄</span>
              <span class="survey-chip-text">Receive Direct Trade-Ins</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerReason" data-val="Move Inventory Fast">
              <span class="survey-chip-icon">📱</span>
              <span class="survey-chip-text">Move Inventory Fast</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerReason" data-val="Access Hub Diagnostics">
              <span class="survey-chip-icon">🔬</span>
              <span class="survey-chip-text">Access Hub Diagnostics</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerReason" data-val="Other">
              <span class="survey-chip-icon">✍️</span>
              <span class="survey-chip-text">Other Goal</span>
              <span class="survey-chip-check"></span>
            </div>
          </div>
          <div class="survey-other-wrap" id="dealerReasonOtherWrap">
            <input type="text" class="onboarding-input" id="dealerReasonOtherInput" placeholder="Tell us your primary store goal...">
          </div>
        </div>

        <!-- Question 3: Estimated Weekly Volume -->
        <div class="survey-question-block">
          <div class="survey-question-header">
            <span class="survey-question-title">
              <span>📊</span> Estimated weekly phone volume
            </span>
            <span class="survey-question-hint">Approximate</span>
          </div>
          <div class="survey-chips-grid" id="dealerVolumeChips">
            <div class="survey-chip" data-group="dealerVolume" data-val="1 - 5 phones / week">
              <span class="survey-chip-icon">📦</span>
              <span class="survey-chip-text">1 - 5 phones / wk</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip active" data-group="dealerVolume" data-val="5 - 15 phones / week">
              <span class="survey-chip-icon">📦</span>
              <span class="survey-chip-text">5 - 15 phones / wk</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerVolume" data-val="15 - 30 phones / week">
              <span class="survey-chip-icon">📦</span>
              <span class="survey-chip-text">15 - 30 phones / wk</span>
              <span class="survey-chip-check"></span>
            </div>
            <div class="survey-chip" data-group="dealerVolume" data-val="30+ phones / week">
              <span class="survey-chip-icon">🚀</span>
              <span class="survey-chip-text">30+ phones / wk</span>
              <span class="survey-chip-check"></span>
            </div>
          </div>
        </div>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-secondary" id="btnDealerStep3Back">&larr; Back</button>
        <button type="button" class="btn-onboarding-primary" id="btnDealerStep3Next">
          <span>Save &amp; Continue</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
        </button>
      </div>
    </div>

    <!-- STEP 4: VERIFICATION ROADMAP -->
    <div class="onboarding-step-panel" data-step="4">
      <div class="onboarding-badge">🛡️ Step 4 of 5 &bull; Verification Roadmap</div>
      <h2 class="onboarding-title">How to get Verified</h2>
      <p class="onboarding-subtitle">Verification takes under 5 minutes and unlocks unlimited phone listings on NaijaSwap.</p>

      <div class="onboarding-checklist-preview">
        <div class="check-item-preview">
          <div class="check-num">1</div>
          <div class="check-content">
            <strong>Government ID</strong>
            <span>NIN Slip, Driver's License, or International Passport</span>
          </div>
        </div>
        <div class="check-item-preview">
          <div class="check-num">2</div>
          <div class="check-content">
            <strong>Store Front Proof / Geotag</strong>
            <span>Clear photo showing your shop sign or plaza unit number</span>
          </div>
        </div>
        <div class="check-item-preview">
          <div class="check-num">3</div>
          <div class="check-content">
            <strong>CAC Business Registration (Optional for Tier 1)</strong>
            <span>CAC certificate for premium 'Platinum Verified Partner' ranking</span>
          </div>
        </div>
        <div class="check-item-preview">
          <div class="check-num">4</div>
          <div class="check-content">
            <strong>Settlement Bank Account</strong>
            <span>Nigerian bank account for receiving direct customer trade-in settlements</span>
          </div>
        </div>
      </div>

      <div class="onboarding-actions-row">
        <button type="button" class="btn-onboarding-secondary" id="btnDealerStep4Back">&larr; Back</button>
        <button type="button" class="btn-onboarding-primary" id="btnDealerStep4Next">
          <span>Ready to Launch &rarr;</span>
        </button>
      </div>
    </div>

    <!-- STEP 5: LAUNCH OPTIONS -->
    <div class="onboarding-step-panel" data-step="5">
      <div class="onboarding-success-icon">🚀</div>
      <h2 class="onboarding-title">Store Profile Configured!</h2>
      <p class="onboarding-subtitle">Your store details have been saved completely. You can now complete your verification or start managing your store.</p>

      <div class="onboarding-launch-cards">
        <a href="dealer-verification.html" class="launch-card-btn highlight" id="btnLaunchVerification">
          <div class="launch-icon">🛡️</div>
          <div class="launch-info">
            <strong>Complete Verification Now (Recommended)</strong>
            <span>Upload ID & shop photo to activate listings in ~24 hours</span>
          </div>
          <div class="launch-arrow">&rarr;</div>
        </a>

        <button type="button" class="launch-card-btn" id="btnLaunchDashboard">
          <div class="launch-icon">🏬</div>
          <div class="launch-info">
            <strong>Go to Store Dashboard</strong>
            <span>View inventory tools and manage pending trade-ins</span>
          </div>
          <div class="launch-arrow">&rarr;</div>
        </button>
      </div>
    </div>
  `;
}

/**
 * Logic and Event Listeners for the Onboarding Wizard
 */
function setupOnboardingWizardLogic(modal, user, role, startStep = 1) {
  let currentStep = startStep || 1;
  const isDealer = role === 'dealer';
  const uid = user ? user.uid : (auth.currentUser ? auth.currentUser.uid : '');

  const stepPanels = modal.querySelectorAll('.onboarding-step-panel');
  const stepDots = modal.querySelectorAll('.step-dot');
  const closeBtn = modal.querySelector('#closeOnboardingBtn');

  function goToStep(step) {
    currentStep = step;
    stepPanels.forEach(p => {
      p.classList.toggle('active', parseInt(p.getAttribute('data-step')) === step);
    });
    stepDots.forEach(d => {
      const s = parseInt(d.getAttribute('data-step'));
      d.classList.toggle('active', s === step);
      d.classList.toggle('done', s < step);
    });
  }

  // Chip selection helper
  function setupChipSelection(groupName, otherWrapId) {
    const chips = modal.querySelectorAll(`.survey-chip[data-group="${groupName}"]`);
    const otherWrap = otherWrapId ? modal.querySelector(`#${otherWrapId}`) : null;
    chips.forEach(chip => {
      chip.addEventListener('click', () => {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        const val = chip.getAttribute('data-val');
        if (otherWrap) {
          if (val === 'Other') {
            otherWrap.classList.add('visible');
            const input = otherWrap.querySelector('input');
            if (input) input.focus();
          } else {
            otherWrap.classList.remove('visible');
          }
        }
      });
    });
  }

  function getSelectedChipValue(groupName, otherInputId) {
    const activeChip = modal.querySelector(`.survey-chip[data-group="${groupName}"].active`);
    if (!activeChip) return '';
    const val = activeChip.getAttribute('data-val') || '';
    if (val === 'Other' && otherInputId) {
      const otherInput = modal.querySelector(`#${otherInputId}`);
      const otherVal = otherInput?.value.trim();
      return otherVal ? `Other: ${otherVal}` : 'Other';
    }
    return val;
  }

  // Pre-fill existing survey choices if saved
  function prefillSurvey(groupName, savedVal, otherInputId, otherWrapId) {
    if (!savedVal) return;
    const chips = modal.querySelectorAll(`.survey-chip[data-group="${groupName}"]`);
    let matched = false;
    chips.forEach(chip => {
      const val = chip.getAttribute('data-val');
      if (val === savedVal) {
        chips.forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        matched = true;
      }
    });
    if (!matched && savedVal.startsWith('Other') && otherInputId && otherWrapId) {
      chips.forEach(chip => {
        if (chip.getAttribute('data-val') === 'Other') {
          chips.forEach(c => c.classList.remove('active'));
          chip.classList.add('active');
          const otherWrap = modal.querySelector(`#${otherWrapId}`);
          const otherInput = modal.querySelector(`#${otherInputId}`);
          if (otherWrap) otherWrap.classList.add('visible');
          if (otherInput) otherInput.value = savedVal.replace(/^Other:\s*/, '');
        }
      });
    }
  }

  // Helper: cleanly close and record completion in Firestore & localStorage
  const handleModalClose = async () => {
    setOnboardingStatus(uid, true);
    if (uid) {
      try {
        await setDoc(doc(db, 'users', uid), {
          uid: uid,
          onboardingCompleted: true,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (_) {}
    }
    closeOnboardingModal();
  };

  // Close Button
  if (closeBtn) {
    closeBtn.addEventListener('click', handleModalClose);
  }

  // Backdrop click to close safely
  modal.addEventListener('click', (e) => {
    if (e.target === modal) {
      handleModalClose();
    }
  });

  // Step Dots navigation (only to previously completed steps or current)
  stepDots.forEach(d => {
    d.addEventListener('click', () => {
      const s = parseInt(d.getAttribute('data-step'));
      if (s <= currentStep) goToStep(s);
    });
  });

  if (!isDealer) {
    // --- SWAPPER FLOW LOGIC ---
    const btnStep1Next = modal.querySelector('#btnStep1Next');
    const btnStep2Back = modal.querySelector('#btnStep2Back');
    const btnStep2Next = modal.querySelector('#btnStep2Next');
    const btnStep3Back = modal.querySelector('#btnStep3Back');
    const btnStep3Next = modal.querySelector('#btnStep3Next');
    const btnStep4Explore = modal.querySelector('#btnStep4Explore');
    const btnStep4Done = modal.querySelector('#btnStep4Done');

    const inputName = modal.querySelector('#obFullName');
    const inputWhatsApp = modal.querySelector('#obWhatsApp');
    const selectHub = modal.querySelector('#obPreferredHub');

    // Pre-fill existing user info
    const localProfile = uid ? getStoredProfile(uid) : {};
    if (inputName) {
      inputName.value = user?.displayName || localProfile.displayName || localProfile.name || '';
    }
    if (inputWhatsApp) {
      const existingPhone = user?.phoneNumber || localStorage.getItem('naijaswap_phone_' + uid) || localStorage.getItem('naijaswap_user_whatsapp_' + uid) || localProfile.phone || '';
      if (existingPhone) {
        inputWhatsApp.value = existingPhone.replace(/^\+234/, '').replace(/^0/, '');
      }
    }
    if (selectHub) {
      const existingHub = localStorage.getItem('naijaswap_default_location') || localProfile.preferredHub;
      if (existingHub) selectHub.value = existingHub;
    }

    // Initialize Chip Groups for Swapper
    setupChipSelection('swapperHear', 'swapperHearOtherWrap');
    setupChipSelection('swapperReason', 'swapperReasonOtherWrap');
    setupChipSelection('swapperBrand');

    // Pre-fill existing saved survey answers if available
    try {
      const savedSurvey = JSON.parse(localStorage.getItem('naijaswap_survey_' + uid) || '{}');
      if (savedSurvey.hearAboutUs) prefillSurvey('swapperHear', savedSurvey.hearAboutUs, 'swapperHearOtherInput', 'swapperHearOtherWrap');
      if (savedSurvey.reasonForJoining) prefillSurvey('swapperReason', savedSurvey.reasonForJoining, 'swapperReasonOtherInput', 'swapperReasonOtherWrap');
      if (savedSurvey.targetBrand) prefillSurvey('swapperBrand', savedSurvey.targetBrand);
    } catch (_) {}

    // Step 1 -> Step 2
    if (btnStep1Next) {
      btnStep1Next.addEventListener('click', () => goToStep(2));
    }

    // Step 2 -> Back & Next
    if (btnStep2Back) btnStep2Back.addEventListener('click', () => goToStep(1));
    if (btnStep2Next) {
      btnStep2Next.addEventListener('click', async () => {
        const rawPhone = (inputWhatsApp?.value || '').replace(/\D/g, '');
        if (rawPhone.length < 10) {
          alert('Please enter a valid Nigerian WhatsApp number (at least 10 digits).');
          inputWhatsApp?.focus();
          return;
        }

        setButtonLoading(btnStep2Next, true, 'Saving details...');
        try {
          const fullName = inputName?.value.trim() || user?.displayName || 'Swapper';
          const phone = rawPhone.startsWith('234') ? `+${rawPhone}` : `+234${rawPhone.replace(/^0/, '')}`;
          const hub = selectHub?.value || 'Computer Village, Ikeja, Lagos';

          // Update Firebase Auth displayName
          if (auth.currentUser && fullName) {
            try {
              await updateProfile(auth.currentUser, { displayName: fullName });
            } catch (_) {}
          }

          // Save contact & location locally
          localStorage.setItem('naijaswap_user_whatsapp_' + uid, phone);
          localStorage.setItem('naijaswap_phone_' + uid, phone);
          localStorage.setItem('naijaswap_default_location', hub);

          try {
            const userObj = JSON.parse(localStorage.getItem('naijaswap_user') || '{}');
            userObj.displayName = fullName;
            userObj.phoneNumber = phone;
            userObj.uid = uid;
            localStorage.setItem('naijaswap_user', JSON.stringify(userObj));
          } catch (_) {}

          try {
            const profileKey = 'naijaswap_profile_' + uid;
            const profile = JSON.parse(localStorage.getItem(profileKey) || '{}');
            profile.displayName = fullName;
            profile.name = fullName;
            profile.phone = phone;
            profile.phoneNumber = phone;
            profile.preferredHub = hub;
            localStorage.setItem(profileKey, JSON.stringify(profile));
          } catch (_) {}

          // Update Firestore users collection with contact details
          if (uid) {
            try {
              await setDoc(doc(db, 'users', uid), {
                uid: uid,
                displayName: fullName,
                phoneNumber: phone,
                preferredHub: hub,
                updatedAt: new Date().toISOString()
              }, { merge: true });
            } catch (err) {
              console.warn('[NaijaSwap Onboarding] Firestore sync note:', err?.message || err);
            }
          }

          const nameEl = document.getElementById('headerUserName');
          if (nameEl) nameEl.textContent = fullName;

          goToStep(3);
        } finally {
          setButtonLoading(btnStep2Next, false);
        }
      });
    }

    // Step 3 -> Back & Next (Submit Survey)
    if (btnStep3Back) btnStep3Back.addEventListener('click', () => goToStep(2));
    if (btnStep3Next) {
      btnStep3Next.addEventListener('click', async () => {
        setButtonLoading(btnStep3Next, true, 'Submitting survey...');
        try {
          const hearVal = getSelectedChipValue('swapperHear', 'swapperHearOtherInput') || 'Instagram';
          const reasonVal = getSelectedChipValue('swapperReason', 'swapperReasonOtherInput') || 'Swap / Upgrade my phone';
          const brandVal = getSelectedChipValue('swapperBrand') || 'Apple iPhone';
          const otherHear = modal.querySelector('#swapperHearOtherInput')?.value.trim() || '';
          const otherReason = modal.querySelector('#swapperReasonOtherInput')?.value.trim() || '';

          const fullName = inputName?.value.trim() || user?.displayName || 'Swapper';
          const phone = localStorage.getItem('naijaswap_phone_' + uid) || user?.phoneNumber || '';
          const hub = selectHub?.value || localStorage.getItem('naijaswap_default_location') || 'Computer Village, Ikeja, Lagos';
          const nowIso = new Date().toISOString();

          const surveyPayload = {
            id: uid,
            uid,
            displayName: fullName,
            email: user?.email || '',
            phoneNumber: phone,
            role: 'customer',
            accountType: 'customer',
            hearAboutUs: hearVal,
            hearAboutUsOther: otherHear,
            reasonForJoining: reasonVal,
            reasonOther: otherReason,
            targetBrand: brandVal,
            preferredHub: hub,
            submittedAt: nowIso,
            createdAt: nowIso
          };

          // 1. Mark onboarding completed immediately
          setOnboardingStatus(uid, true);
          sessionStorage.removeItem('naijaswap_first_signup');
          localStorage.setItem('naijaswap_survey_' + uid, JSON.stringify(surveyPayload));
          localStorage.setItem('naijaswap_referral_source', hearVal);
          localStorage.setItem('naijaswap_signup_reason', reasonVal);

          // 2. Direct Firestore writes
          if (uid) {
            try {
              await Promise.allSettled([
                setDoc(doc(db, 'onboardingSurveys', uid), surveyPayload, { merge: true }),
                setDoc(doc(db, 'users', uid), {
                  referralSource: hearVal,
                  referralSourceDetail: otherHear,
                  signupReason: reasonVal,
                  signupReasonDetail: otherReason,
                  targetBrand: brandVal,
                  onboardingSurvey: {
                    hearAboutUs: hearVal,
                    hearAboutUsOther: otherHear,
                    reasonForJoining: reasonVal,
                    reasonOther: otherReason,
                    targetBrand: brandVal,
                    submittedAt: nowIso
                  },
                  surveyCompleted: true,
                  onboardingCompleted: true,
                  updatedAt: nowIso
                }, { merge: true })
              ]);
            } catch (fErr) {
              console.warn('[NaijaSwap Onboarding] Firestore survey write note:', fErr?.message || fErr);
            }
          }

          // 3. Resilient API server sync
          fetch('/api/onboarding/survey', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(surveyPayload)
          }).catch(() => {});

          goToStep(4);
        } finally {
          setButtonLoading(btnStep3Next, false);
        }
      });
    }

    // Step 4 Actions
    function handleSwapperFinish(redirectLocation = true) {
      setOnboardingStatus(uid, true);
      closeOnboardingModal();

      if (redirectLocation) {
        if (window.location.pathname.toLowerCase().includes('dashboard')) {
          const phonesSection = document.getElementById('phonesGrid') || document.querySelector('.phones-grid') || document.querySelector('.search-container');
          if (phonesSection) {
            phonesSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        } else {
          window.location.href = 'dashboard.html#phonesGrid';
        }
      }
    }

    if (btnStep4Explore) {
      btnStep4Explore.addEventListener('click', () => handleSwapperFinish(true));
    }

    if (btnStep4Done) {
      btnStep4Done.addEventListener('click', () => handleSwapperFinish(false));
    }

  } else {
    // --- DEALER FLOW LOGIC ---
    const btnDStep1Next = modal.querySelector('#btnDealerStep1Next');
    const btnDStep2Back = modal.querySelector('#btnDealerStep2Back');
    const btnDStep2Next = modal.querySelector('#btnDealerStep2Next');
    const btnDStep3Back = modal.querySelector('#btnDealerStep3Back');
    const btnDStep3Next = modal.querySelector('#btnDealerStep3Next');
    const btnDStep4Back = modal.querySelector('#btnDealerStep4Back');
    const btnDStep4Next = modal.querySelector('#btnDealerStep4Next');
    const btnLaunchVerif = modal.querySelector('#btnLaunchVerification');
    const btnLaunchDash = modal.querySelector('#btnLaunchDashboard');

    const inputShop = modal.querySelector('#obDealerShopName');
    const selectState = modal.querySelector('#obDealerState');
    const selectCity = modal.querySelector('#obDealerCity');
    const citySuggestions = modal.querySelector('#obDealerCityOptions');
    const inputAddress = modal.querySelector('#obDealerAddress');
    const inputWhatsApp = modal.querySelector('#obDealerWhatsApp');

    // Populate cities dropdown dynamically based on selected state
    function populateCities(selectedState, selectedCity = '') {
      if (!selectCity || !citySuggestions) return;
      citySuggestions.replaceChildren();
      if (selectedState && NIGERIAN_STATES_CITIES[selectedState]) {
        NIGERIAN_STATES_CITIES[selectedState].forEach(c => {
          const opt = document.createElement('option');
          opt.value = c;
          citySuggestions.appendChild(opt);
        });
      }
      selectCity.value = selectedCity;
    }

    if (selectState) {
      selectState.addEventListener('change', () => {
        populateCities(selectState.value);
      });
    }

    // Pre-fill existing stored shop, state, city & phone
    const cachedShop = localStorage.getItem('naijaswap_shop_' + uid) || '';
    if (inputShop && cachedShop) inputShop.value = cachedShop;

    const cachedState = localStorage.getItem('naijaswap_dealer_state_' + uid) || '';
    const cachedCity = localStorage.getItem('naijaswap_dealer_city_' + uid) || '';
    if (selectState && cachedState) {
      selectState.value = cachedState;
      populateCities(cachedState, cachedCity);
    }

    const cachedAddress = localStorage.getItem('naijaswap_dealer_address_' + uid) || '';
    if (inputAddress && cachedAddress) inputAddress.value = cachedAddress;

    const cachedPhone = localStorage.getItem('naijaswap_dealer_phone_' + uid) || localStorage.getItem('naijaswap_phone_' + uid) || '';
    if (inputWhatsApp && cachedPhone) {
      inputWhatsApp.value = cachedPhone.replace(/^\+234/, '').replace(/^0/, '');
    }

    // Initialize Dealer Chip Groups
    setupChipSelection('dealerHear', 'dealerHearOtherWrap');
    setupChipSelection('dealerReason', 'dealerReasonOtherWrap');
    setupChipSelection('dealerVolume');

    // Pre-fill existing saved survey answers if available
    try {
      const savedSurvey = JSON.parse(localStorage.getItem('naijaswap_survey_' + uid) || '{}');
      if (savedSurvey.hearAboutUs) prefillSurvey('dealerHear', savedSurvey.hearAboutUs, 'dealerHearOtherInput', 'dealerHearOtherWrap');
      if (savedSurvey.reasonForJoining) prefillSurvey('dealerReason', savedSurvey.reasonForJoining, 'dealerReasonOtherInput', 'dealerReasonOtherWrap');
      if (savedSurvey.dealerVolume) prefillSurvey('dealerVolume', savedSurvey.dealerVolume);
    } catch (_) {}

    if (btnDStep1Next) btnDStep1Next.addEventListener('click', () => goToStep(2));
    if (btnDStep2Back) btnDStep2Back.addEventListener('click', () => goToStep(1));

    if (btnDStep2Next) {
      btnDStep2Next.addEventListener('click', async () => {
        const shopName = inputShop?.value.trim();
        const state = selectState?.value || '';
        const city = selectCity?.value || '';
        const hub = state && city ? `${city}, ${state}` : (state || city || '');
        const address = inputAddress?.value.trim();
        const rawPhone = (inputWhatsApp?.value || '').replace(/\D/g, '');

        if (!shopName) {
          alert('Please enter your shop or business name.');
          inputShop?.focus();
          return;
        }

        if (!state) {
          alert('Please select your state.');
          selectState?.focus();
          return;
        }

        setButtonLoading(btnDStep2Next, true, 'Saving details...');
        try {
          const phone = rawPhone ? (rawPhone.startsWith('234') ? `+${rawPhone}` : `+234${rawPhone.replace(/^0/, '')}`) : '';

          // Update Firebase Auth displayName
          if (auth.currentUser && shopName) {
            try {
              await updateProfile(auth.currentUser, { displayName: shopName });
            } catch (_) {}
          }

          // Save store details locally
          localStorage.setItem('naijaswap_shop_' + uid, shopName);
          localStorage.setItem('naijaswap_dealer_state_' + uid, state);
          localStorage.setItem('naijaswap_dealer_city_' + uid, city);
          localStorage.setItem('naijaswap_dealer_hub_' + uid, hub);
          if (address) localStorage.setItem('naijaswap_dealer_address_' + uid, address);
          if (phone) {
            localStorage.setItem('naijaswap_dealer_phone_' + uid, phone);
            localStorage.setItem('naijaswap_phone_' + uid, phone);
          }

          try {
            const profileKey = 'naijaswap_profile_' + uid;
            const profile = JSON.parse(localStorage.getItem(profileKey) || '{}');
            profile.businessName = shopName;
            profile.storeName = shopName;
            if (address) profile.shopAddress = address;
            if (phone) profile.phone = phone;
            profile.state = state;
            profile.city = city;
            profile.preferredHub = hub;
            localStorage.setItem(profileKey, JSON.stringify(profile));
          } catch (_) {}

          // Update active DOM store header
          const topName = document.getElementById('topStoreName');
          if (topName) topName.textContent = shopName;

          goToStep(3);
        } finally {
          setButtonLoading(btnDStep2Next, false);
        }
      });
    }

    // Step 3 -> Back & Next (Submit Dealer Survey)
    if (btnDStep3Back) btnDStep3Back.addEventListener('click', () => goToStep(2));
    if (btnDStep3Next) {
      btnDStep3Next.addEventListener('click', async () => {
        setButtonLoading(btnDStep3Next, true, 'Saving survey...');
        try {
          const hearVal = getSelectedChipValue('dealerHear', 'dealerHearOtherInput') || 'Instagram';
          const reasonVal = getSelectedChipValue('dealerReason', 'dealerReasonOtherInput') || 'Expand Customer Reach';
          const volumeVal = getSelectedChipValue('dealerVolume') || '5 - 15 phones / week';
          const otherHear = modal.querySelector('#dealerHearOtherInput')?.value.trim() || '';
          const otherReason = modal.querySelector('#dealerReasonOtherInput')?.value.trim() || '';

          const shopName = inputShop?.value.trim() || localStorage.getItem('naijaswap_shop_' + uid) || 'Dealer Store';
          const phone = localStorage.getItem('naijaswap_dealer_phone_' + uid) || '';
          const state = selectState?.value || localStorage.getItem('naijaswap_dealer_state_' + uid) || '';
          const city = selectCity?.value || localStorage.getItem('naijaswap_dealer_city_' + uid) || '';
          const hub = state && city ? `${city}, ${state}` : (state || city || '');
          const address = inputAddress?.value.trim() || localStorage.getItem('naijaswap_dealer_address_' + uid) || '';
          const nowIso = new Date().toISOString();

          const surveyPayload = {
            id: uid,
            uid,
            displayName: shopName,
            storeName: shopName,
            email: user?.email || '',
            phoneNumber: phone,
            role: 'dealer',
            accountType: 'dealer',
            hearAboutUs: hearVal,
            hearAboutUsOther: otherHear,
            reasonForJoining: reasonVal,
            reasonOther: otherReason,
            dealerVolume: volumeVal,
            preferredHub: hub,
            state,
            city,
            submittedAt: nowIso,
            createdAt: nowIso
          };

          // 1. Mark onboarding completed immediately
          setOnboardingStatus(uid, true);
          sessionStorage.removeItem('naijaswap_first_signup');
          localStorage.setItem('naijaswap_survey_' + uid, JSON.stringify(surveyPayload));
          localStorage.setItem('naijaswap_referral_source', hearVal);
          localStorage.setItem('naijaswap_signup_reason', reasonVal);

          // 2. Direct Firestore writes
          if (uid) {
            try {
              await Promise.allSettled([
                setDoc(doc(db, 'onboardingSurveys', uid), surveyPayload, { merge: true }),
                setDoc(doc(db, 'users', uid), {
                  displayName: shopName,
                  shopName: shopName,
                  storeName: shopName,
                  businessName: shopName,
                  phoneNumber: phone,
                  state: state,
                  city: city,
                  hub: hub,
                  preferredHub: hub,
                  shopAddress: address,
                  referralSource: hearVal,
                  referralSourceDetail: otherHear,
                  signupReason: reasonVal,
                  signupReasonDetail: otherReason,
                  onboardingSurvey: {
                    hearAboutUs: hearVal,
                    hearAboutUsOther: otherHear,
                    reasonForJoining: reasonVal,
                    reasonOther: otherReason,
                    dealerVolume: volumeVal,
                    submittedAt: nowIso
                  },
                  surveyCompleted: true,
                  onboardingCompleted: true,
                  updatedAt: nowIso
                }, { merge: true }),
                setDoc(doc(db, 'dealers', uid), {
                  shopName: shopName,
                  storeName: shopName,
                  businessName: shopName,
                  displayName: shopName,
                  phoneNumber: phone,
                  hotline: phone,
                  state: state,
                  city: city,
                  hub: hub,
                  shopAddress: address,
                  referralSource: hearVal,
                  signupReason: reasonVal,
                  onboardingSurvey: surveyPayload,
                  onboardingCompleted: true,
                  updatedAt: nowIso
                }, { merge: true }),
                setDoc(doc(db, 'dealerProfiles', uid), {
                  storeOwnerUid: uid,
                  storeName: shopName,
                  phoneNumber: phone,
                  address: address,
                  state: state,
                  city: city,
                  hub: hub,
                  referralSource: hearVal,
                  signupReason: reasonVal,
                  dealerVolume: volumeVal,
                  onboardingSurvey: surveyPayload,
                  onboardingCompleted: true,
                  updatedAt: nowIso
                }, { merge: true })
              ]);
            } catch (dErr) {
              console.warn('[NaijaSwap Onboarding] Firestore dealer sync note:', dErr?.message || dErr);
            }
          }

          // 3. Resilient API server sync
          fetch('/api/onboarding/survey', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(surveyPayload)
          }).catch(() => {});

          goToStep(4);
        } finally {
          setButtonLoading(btnDStep3Next, false);
        }
      });
    }

    if (btnDStep4Back) btnDStep4Back.addEventListener('click', () => goToStep(3));
    if (btnDStep4Next) btnDStep4Next.addEventListener('click', () => goToStep(5));

    if (btnLaunchVerif) {
      btnLaunchVerif.addEventListener('click', () => {
        setOnboardingStatus(uid, true);
        closeOnboardingModal();
      });
    }

    if (btnLaunchDash) {
      btnLaunchDash.addEventListener('click', () => {
        setOnboardingStatus(uid, true);
        closeOnboardingModal();
      });
    }
  }

  // Initialize starting step (default 1, or 3 if user already has profile)
  goToStep(startStep || 1);
}

/**
 * Render Interactive "Getting Started" Checklist Banner on the Dashboard
 * (Banner has been completely disabled across all pages per user request; removes any residual DOM elements)
 */
export function renderGettingStartedWidget(user, role = 'customer') {
  const container = document.getElementById('gettingStartedChecklistContainer');
  if (container) {
    container.remove();
  }
  document.querySelectorAll('.getting-started-banner, .gs-card').forEach(el => el.remove());
}

// Expose globally on window for manual triggers and menu dropdowns
if (typeof window !== 'undefined') {
  window.NaijaSwapOnboarding = {
    init: initOnboarding,
    open: openOnboardingModal,
    close: closeOnboardingModal,
    renderChecklist: renderGettingStartedWidget
  };
}
