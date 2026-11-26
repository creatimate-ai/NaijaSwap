// js/device-specs.js
// NaijaSwap Device Knowledge Base & Technical Verification Specifications

export const BRANDS_AND_MODELS = {
  'Apple': [
    'iPhone 16 Pro Max',
    'iPhone 16 Pro',
    'iPhone 16 Plus',
    'iPhone 16',
    'iPhone 15 Pro Max',
    'iPhone 15 Pro',
    'iPhone 15 Plus',
    'iPhone 15',
    'iPhone 14 Pro Max',
    'iPhone 14 Pro',
    'iPhone 14 Plus',
    'iPhone 14',
    'iPhone 13 Pro Max',
    'iPhone 13 Pro',
    'iPhone 13',
    'iPhone 13 mini',
    'iPhone 12 Pro Max',
    'iPhone 12 Pro',
    'iPhone 12',
    'iPhone 12 mini',
    'iPhone 11 Pro Max',
    'iPhone 11 Pro',
    'iPhone 11',
    'iPhone XS Max',
    'iPhone XS',
    'iPhone XR',
    'iPhone X',
    'iPhone SE (3rd Gen)',
    'iPhone SE (2nd Gen)',
    'iPhone 8 Plus',
    'iPhone 8'
  ],
  'Samsung': [
    'Galaxy S24 Ultra',
    'Galaxy S24+',
    'Galaxy S24',
    'Galaxy S24 FE',
    'Galaxy S23 Ultra',
    'Galaxy S23+',
    'Galaxy S23',
    'Galaxy S23 FE',
    'Galaxy S22 Ultra',
    'Galaxy S22+',
    'Galaxy S22',
    'Galaxy S21 Ultra',
    'Galaxy S21+',
    'Galaxy S21',
    'Galaxy S21 FE',
    'Galaxy S20 Ultra',
    'Galaxy S20+',
    'Galaxy S20',
    'Galaxy S20 FE',
    'Galaxy Note 20 Ultra',
    'Galaxy Note 20',
    'Galaxy Note 10+',
    'Galaxy Z Fold 5',
    'Galaxy Z Fold 4',
    'Galaxy Z Flip 5',
    'Galaxy Z Flip 4',
    'Galaxy A55 5G',
    'Galaxy A54 5G',
    'Galaxy A35 5G',
    'Galaxy A34 5G',
    'Galaxy A25 5G',
    'Galaxy A15'
  ],
  'Google Pixel': [
    'Pixel 9 Pro XL',
    'Pixel 9 Pro',
    'Pixel 9',
    'Pixel 8 Pro',
    'Pixel 8',
    'Pixel 8a',
    'Pixel 7 Pro',
    'Pixel 7',
    'Pixel 7a',
    'Pixel 6 Pro',
    'Pixel 6',
    'Pixel 6a'
  ],
  'Tecno': [
    'Camon 30 Premier 5G',
    'Camon 30 Pro 5G',
    'Camon 30 5G',
    'Camon 30',
    'Camon 20 Premier 5G',
    'Camon 20 Pro 5G',
    'Camon 20 Pro',
    'Phantom V Fold',
    'Phantom V Flip',
    'Phantom X2 Pro',
    'Spark 20 Pro+',
    'Spark 20 Pro',
    'Spark 20',
    'Spark 10 Pro',
    'Pova 6 Pro 5G',
    'Pova 5 Pro 5G'
  ],
  'Infinix': [
    'Zero 30 5G',
    'Zero Ultra',
    'Zero 20',
    'Note 40 Pro+ 5G',
    'Note 40 Pro',
    'Note 40',
    'Note 30 Pro',
    'Note 30',
    'Hot 40 Pro',
    'Hot 40',
    'Hot 30',
    'GT 20 Pro 5G',
    'GT 10 Pro'
  ],
  'Xiaomi': [
    'Xiaomi 14 Ultra',
    'Xiaomi 14',
    'Xiaomi 13 Pro',
    'Xiaomi 13',
    'Redmi Note 13 Pro+ 5G',
    'Redmi Note 13 Pro 5G',
    'Redmi Note 13',
    'Redmi Note 12 Pro+ 5G',
    'Redmi Note 12 Pro',
    'Redmi 13C',
    'Redmi 12',
    'Poco F6 Pro',
    'Poco F5',
    'Poco X6 Pro'
  ],
  'OnePlus': [
    'OnePlus 12',
    'OnePlus 12R',
    'OnePlus 11',
    'OnePlus 10 Pro',
    'OnePlus Nord 3 5G'
  ],
  'Other': [
    'Other Smartphone'
  ]
};

// Accurate manufacturer specifications table
export const MODEL_SPECS_CATALOG = {
  // Apple iPhones
  'iphone 16 pro max': {
    chipset: 'Apple A18 Pro (3nm)',
    screenType: '6.9" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '48MP Fusion Triple Camera (5x Optical Telephoto)',
    frontCamera: '12MP TrueDepth Camera with Autofocus',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 16 pro': {
    chipset: 'Apple A18 Pro (3nm)',
    screenType: '6.3" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '48MP Fusion Triple Camera (5x Optical Telephoto)',
    frontCamera: '12MP TrueDepth Camera with Autofocus',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 16 plus': {
    chipset: 'Apple A18 (3nm)',
    screenType: '6.7" Super Retina XDR OLED',
    rearCamera: '48MP Fusion Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 16': {
    chipset: 'Apple A18 (3nm)',
    screenType: '6.1" Super Retina XDR OLED',
    rearCamera: '48MP Fusion Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 15 pro max': {
    chipset: 'Apple A17 Pro (3nm)',
    screenType: '6.7" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '48MP Triple Camera System (5x Optical Telephoto)',
    frontCamera: '12MP TrueDepth Camera with Autofocus',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 15 pro': {
    chipset: 'Apple A17 Pro (3nm)',
    screenType: '6.1" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '48MP Triple Camera System (3x Optical Telephoto)',
    frontCamera: '12MP TrueDepth Camera with Autofocus',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 15 plus': {
    chipset: 'Apple A16 Bionic (4nm)',
    screenType: '6.7" Super Retina XDR OLED',
    rearCamera: '48MP Dual Camera System (2x Telephoto crop)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 15': {
    chipset: 'Apple A16 Bionic (4nm)',
    screenType: '6.1" Super Retina XDR OLED',
    rearCamera: '48MP Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 14 pro max': {
    chipset: 'Apple A16 Bionic (4nm)',
    screenType: '6.7" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '48MP Triple Camera System (3x Telephoto)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 14 pro': {
    chipset: 'Apple A16 Bionic (4nm)',
    screenType: '6.1" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '48MP Triple Camera System (3x Telephoto)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 14 plus': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '6.7" Super Retina XDR OLED',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 14': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '6.1" Super Retina XDR OLED',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 13 pro max': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '6.7" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '12MP Pro Triple Camera (3x Telephoto)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 13 pro': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '6.1" Super Retina XDR OLED (120Hz ProMotion)',
    rearCamera: '12MP Pro Triple Camera (3x Telephoto)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 13': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '6.1" Super Retina XDR OLED',
    rearCamera: '12MP Dual Diagonal Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 13 mini': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '5.4" Super Retina XDR OLED',
    rearCamera: '12MP Dual Diagonal Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 12 pro max': {
    chipset: 'Apple A14 Bionic (5nm)',
    screenType: '6.7" Super Retina XDR OLED',
    rearCamera: '12MP Pro Triple Camera (LiDAR Scanner)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 12 pro': {
    chipset: 'Apple A14 Bionic (5nm)',
    screenType: '6.1" Super Retina XDR OLED',
    rearCamera: '12MP Pro Triple Camera (LiDAR Scanner)',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 12': {
    chipset: 'Apple A14 Bionic (5nm)',
    screenType: '6.1" Super Retina XDR OLED',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 11 pro max': {
    chipset: 'Apple A13 Bionic (7nm)',
    screenType: '6.5" Super Retina XDR OLED',
    rearCamera: '12MP Triple Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 11 pro': {
    chipset: 'Apple A13 Bionic (7nm)',
    screenType: '5.8" Super Retina XDR OLED',
    rearCamera: '12MP Triple Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone 11': {
    chipset: 'Apple A13 Bionic (7nm)',
    screenType: '6.1" Liquid Retina IPS LCD',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '12MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone xs max': {
    chipset: 'Apple A12 Bionic (7nm)',
    screenType: '6.5" Super Retina OLED',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '7MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone xs': {
    chipset: 'Apple A12 Bionic (7nm)',
    screenType: '5.8" Super Retina OLED',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '7MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone xr': {
    chipset: 'Apple A12 Bionic (7nm)',
    screenType: '6.1" Liquid Retina IPS LCD',
    rearCamera: '12MP Single Camera',
    frontCamera: '7MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone x': {
    chipset: 'Apple A11 Bionic',
    screenType: '5.8" Super Retina OLED',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '7MP TrueDepth Camera',
    biometricsType: 'Face ID',
    hasTrueTone: true
  },
  'iphone se (3rd gen)': {
    chipset: 'Apple A15 Bionic (5nm)',
    screenType: '4.7" Retina HD IPS LCD',
    rearCamera: '12MP Wide Camera',
    frontCamera: '7MP FaceTime HD Camera',
    biometricsType: 'Touch ID',
    hasTrueTone: true
  },
  'iphone se (2nd gen)': {
    chipset: 'Apple A13 Bionic (7nm)',
    screenType: '4.7" Retina HD IPS LCD',
    rearCamera: '12MP Wide Camera',
    frontCamera: '7MP FaceTime HD Camera',
    biometricsType: 'Touch ID',
    hasTrueTone: true
  },
  'iphone 8 plus': {
    chipset: 'Apple A11 Bionic',
    screenType: '5.5" Retina HD IPS LCD',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '7MP FaceTime HD Camera',
    biometricsType: 'Touch ID',
    hasTrueTone: true
  },
  'iphone 8': {
    chipset: 'Apple A11 Bionic',
    screenType: '4.7" Retina HD IPS LCD',
    rearCamera: '12MP Wide Camera',
    frontCamera: '7MP FaceTime HD Camera',
    biometricsType: 'Touch ID',
    hasTrueTone: true
  },

  // Samsung Galaxy
  'galaxy s24 ultra': {
    chipset: 'Qualcomm Snapdragon 8 Gen 3 for Galaxy',
    screenType: '6.8" Dynamic AMOLED 2X (120Hz, 2600 nits)',
    rearCamera: '200MP Quad Camera (50MP 5x Periscope + 10MP 3x + 12MP UW)',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s24+': {
    chipset: 'Exynos 2400 / Snapdragon 8 Gen 3',
    screenType: '6.7" Dynamic AMOLED 2X (120Hz, QHD+)',
    rearCamera: '50MP Triple Camera System (3x Optical Telephoto)',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s24 plus': {
    chipset: 'Exynos 2400 / Snapdragon 8 Gen 3',
    screenType: '6.7" Dynamic AMOLED 2X (120Hz, QHD+)',
    rearCamera: '50MP Triple Camera System (3x Optical Telephoto)',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s24': {
    chipset: 'Exynos 2400 / Snapdragon 8 Gen 3',
    screenType: '6.2" Dynamic AMOLED 2X (120Hz, FHD+)',
    rearCamera: '50MP Triple Camera System (3x Optical Telephoto)',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s23 ultra': {
    chipset: 'Qualcomm Snapdragon 8 Gen 2 for Galaxy',
    screenType: '6.8" Dynamic AMOLED 2X (120Hz, 1750 nits)',
    rearCamera: '200MP Quad Camera (10MP 10x Periscope + 10MP 3x + 12MP UW)',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s23+': {
    chipset: 'Qualcomm Snapdragon 8 Gen 2 for Galaxy',
    screenType: '6.6" Dynamic AMOLED 2X (120Hz)',
    rearCamera: '50MP Triple Camera System',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s23': {
    chipset: 'Qualcomm Snapdragon 8 Gen 2 for Galaxy',
    screenType: '6.1" Dynamic AMOLED 2X (120Hz)',
    rearCamera: '50MP Triple Camera System',
    frontCamera: '12MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s22 ultra': {
    chipset: 'Snapdragon 8 Gen 1 / Exynos 2200',
    screenType: '6.8" Dynamic AMOLED 2X (120Hz)',
    rearCamera: '108MP Quad Camera (10x Optical Periscope)',
    frontCamera: '40MP Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s22': {
    chipset: 'Snapdragon 8 Gen 1 / Exynos 2200',
    screenType: '6.1" Dynamic AMOLED 2X (120Hz)',
    rearCamera: '50MP Triple Camera System',
    frontCamera: '10MP Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy s21 ultra': {
    chipset: 'Snapdragon 888 / Exynos 2100',
    screenType: '6.8" Dynamic AMOLED 2X (120Hz)',
    rearCamera: '108MP Quad Camera System',
    frontCamera: '40MP Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy z fold 5': {
    chipset: 'Snapdragon 8 Gen 2 for Galaxy',
    screenType: '7.6" Foldable Dynamic AMOLED 2X (120Hz)',
    rearCamera: '50MP Triple Camera System',
    frontCamera: '4MP Under-Display + 10MP Cover Camera',
    biometricsType: 'Side-Mounted Fingerprint',
    hasTrueTone: false
  },
  'galaxy z flip 5': {
    chipset: 'Snapdragon 8 Gen 2 for Galaxy',
    screenType: '6.7" Foldable Dynamic AMOLED 2X (120Hz)',
    rearCamera: '12MP Dual Camera System',
    frontCamera: '10MP Selfie Camera',
    biometricsType: 'Side-Mounted Fingerprint',
    hasTrueTone: false
  },
  'galaxy note 20 ultra': {
    chipset: 'Snapdragon 865+ / Exynos 990',
    screenType: '6.9" Dynamic AMOLED 2X (120Hz)',
    rearCamera: '108MP Triple Camera (5x Optical Periscope)',
    frontCamera: '10MP Dual Pixel Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy a55 5g': {
    chipset: 'Samsung Exynos 1480 (4nm)',
    screenType: '6.6" Super AMOLED (120Hz)',
    rearCamera: '50MP Triple Camera System (OIS)',
    frontCamera: '32MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'galaxy a54 5g': {
    chipset: 'Samsung Exynos 1380 (5nm)',
    screenType: '6.4" Super AMOLED (120Hz)',
    rearCamera: '50MP Triple Camera System (OIS)',
    frontCamera: '32MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },

  // Google Pixel
  'pixel 9 pro xl': {
    chipset: 'Google Tensor G4 (4nm)',
    screenType: '6.8" Super Actua LTPO OLED (120Hz, 3000 nits)',
    rearCamera: '50MP Triple Camera (48MP 5x Telephoto + 48MP UW)',
    frontCamera: '42MP Dual PD Selfie Camera with Autofocus',
    biometricsType: 'Ultrasonic Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },
  'pixel 9 pro': {
    chipset: 'Google Tensor G4 (4nm)',
    screenType: '6.3" Super Actua LTPO OLED (120Hz, 3000 nits)',
    rearCamera: '50MP Triple Camera (48MP 5x Telephoto + 48MP UW)',
    frontCamera: '42MP Dual PD Selfie Camera with Autofocus',
    biometricsType: 'Ultrasonic Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },
  'pixel 9': {
    chipset: 'Google Tensor G4 (4nm)',
    screenType: '6.3" Actua OLED (120Hz)',
    rearCamera: '50MP Dual Camera (48MP Ultrawide)',
    frontCamera: '10.5MP Dual PD Selfie Camera',
    biometricsType: 'Ultrasonic Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },
  'pixel 8 pro': {
    chipset: 'Google Tensor G3 (4nm)',
    screenType: '6.7" Super Actua LTPO OLED (120Hz)',
    rearCamera: '50MP Triple Camera System (5x Optical Telephoto)',
    frontCamera: '10.5MP Dual PD Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },
  'pixel 8': {
    chipset: 'Google Tensor G3 (4nm)',
    screenType: '6.2" Actua OLED (120Hz)',
    rearCamera: '50MP Dual Camera System',
    frontCamera: '10.5MP Dual PD Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },
  'pixel 7 pro': {
    chipset: 'Google Tensor G2 (5nm)',
    screenType: '6.7" LTPO AMOLED (120Hz)',
    rearCamera: '50MP Triple Camera (5x Optical Telephoto)',
    frontCamera: '10.8MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },
  'pixel 7': {
    chipset: 'Google Tensor G2 (5nm)',
    screenType: '6.3" AMOLED (90Hz)',
    rearCamera: '50MP Dual Camera System',
    frontCamera: '10.8MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint & Face Unlock',
    hasTrueTone: false
  },

  // Tecno
  'camon 30 premier 5g': {
    chipset: 'MediaTek Dimensity 8200 Ultimate (4nm)',
    screenType: '6.77" 1.5K LTPO AMOLED (120Hz)',
    rearCamera: '50MP Triple Camera (50MP 3x Periscope Telephoto + 50MP UW)',
    frontCamera: '50MP Eye-tracking AF Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'camon 30 pro 5g': {
    chipset: 'MediaTek Dimensity 8200 Ultimate (4nm)',
    screenType: '6.78" FHD+ AMOLED (144Hz)',
    rearCamera: '50MP Triple Camera System (Sony IMX890 OIS)',
    frontCamera: '50MP Eye AF Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'camon 30': {
    chipset: 'MediaTek Helio G99 Ultimate',
    screenType: '6.78" FHD+ AMOLED (120Hz)',
    rearCamera: '50MP Dual Camera with OIS',
    frontCamera: '50MP Dual-LED Flash Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'phantom v fold': {
    chipset: 'MediaTek Dimensity 9000+ (4nm)',
    screenType: '7.85" Foldable LTPO AMOLED (120Hz)',
    rearCamera: '50MP Triple Camera System (2x Optical Telephoto)',
    frontCamera: '16MP Inner + 32MP Cover Camera',
    biometricsType: 'Side-Mounted Fingerprint',
    hasTrueTone: false
  },
  'spark 20 pro+': {
    chipset: 'MediaTek Helio G99 Ultimate',
    screenType: '6.78" 3D Curved AMOLED (120Hz)',
    rearCamera: '108MP Ultra Sensing Camera',
    frontCamera: '32MP Glowing Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },

  // Infinix
  'note 40 pro+ 5g': {
    chipset: 'MediaTek Dimensity 7020 (6nm)',
    screenType: '6.78" 3D Curved 120Hz AMOLED',
    rearCamera: '108MP Triple Camera with OIS (3x In-Sensor Zoom)',
    frontCamera: '32MP Selfie Camera with Dual Flash',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'note 40 pro': {
    chipset: 'MediaTek Helio G99 Ultimate',
    screenType: '6.78" 3D Curved 120Hz AMOLED',
    rearCamera: '108MP Triple Camera with OIS',
    frontCamera: '32MP Selfie Camera with Dual Flash',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'zero 30 5g': {
    chipset: 'MediaTek Dimensity 8020 (6nm)',
    screenType: '6.78" 3D Curved AMOLED (144Hz)',
    rearCamera: '108MP Triple Camera with OIS',
    frontCamera: '50MP 4K 60FPS Video Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'gt 20 pro 5g': {
    chipset: 'MediaTek Dimensity 8200 Ultimate with Pixelworks X5 Turbo',
    screenType: '6.78" FHD+ AMOLED (144Hz Gaming Display)',
    rearCamera: '108MP Triple Camera with OIS',
    frontCamera: '32MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },

  // Xiaomi & Redmi
  'xiaomi 14': {
    chipset: 'Qualcomm Snapdragon 8 Gen 3 (4nm)',
    screenType: '6.36" LTPO OLED (120Hz, Dolby Vision, 3000 nits)',
    rearCamera: '50MP Leica Triple Camera (Summilux Lens, 3.2x Telephoto)',
    frontCamera: '32MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'redmi note 13 pro+ 5g': {
    chipset: 'MediaTek Dimensity 7200 Ultra (4nm)',
    screenType: '6.67" 1.5K CrystalRes Curved AMOLED (120Hz, 1800 nits)',
    rearCamera: '200MP Triple Camera with OIS (4x In-Sensor Zoom)',
    frontCamera: '16MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'redmi note 13 pro': {
    chipset: 'Snapdragon 7s Gen 2 / MediaTek Helio G99 Ultra',
    screenType: '6.67" FHD+ AMOLED (120Hz)',
    rearCamera: '200MP Triple Camera with OIS',
    frontCamera: '16MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'poco f6 pro': {
    chipset: 'Qualcomm Snapdragon 8 Gen 2 (4nm)',
    screenType: '6.67" WQHD+ Flow AMOLED (120Hz, 4000 nits)',
    rearCamera: '50MP Triple Camera with Light Fusion 800',
    frontCamera: '16MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },

  // OnePlus
  'oneplus 12': {
    chipset: 'Qualcomm Snapdragon 8 Gen 3 (4nm)',
    screenType: '6.82" 2K ProXDR LTPO AMOLED (120Hz, 4500 nits)',
    rearCamera: '50MP Hasselblad Triple Camera (64MP 3x Periscope + 48MP UW)',
    frontCamera: '32MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  },
  'oneplus 12r': {
    chipset: 'Qualcomm Snapdragon 8 Gen 2 (4nm)',
    screenType: '6.78" 1.5K LTPO4 AMOLED (120Hz)',
    rearCamera: '50MP Triple Camera System (Sony IMX890 OIS)',
    frontCamera: '16MP Selfie Camera',
    biometricsType: 'Optical Under-Display Fingerprint',
    hasTrueTone: false
  }
};

/**
 * Normalizes model lookup string for accurate fuzzy catalog match.
 */
function normalizeModelKey(brand, model) {
  const b = String(brand || '').toLowerCase().trim();
  let m = String(model || '').toLowerCase().trim();
  // Remove duplicate brand prefix if present (e.g. "Apple iPhone 14" -> "iphone 14")
  if (m.startsWith(b + ' ')) {
    m = m.slice(b.length + 1).trim();
  }
  return m;
}

/**
 * Returns accurate manufacturer specifications for a given brand and model.
 * If model is not in catalog, returns reasonable, model-aware details without
 * generic filler like "High-Performance Chipset".
 */
export function lookupDeviceSpecs(brand, model) {
  const normKey = normalizeModelKey(brand, model);
  const bLower = String(brand || '').toLowerCase();

  // 1. Direct match in catalog
  if (MODEL_SPECS_CATALOG[normKey]) {
    const res = { ...MODEL_SPECS_CATALOG[normKey] };
    if (!res.camera && res.rearCamera) res.camera = res.rearCamera;
    return res;
  }

  // 2. Substring match
  const matchedKey = Object.keys(MODEL_SPECS_CATALOG).find(k => normKey.includes(k) || k.includes(normKey));
  if (matchedKey) {
    const res = { ...MODEL_SPECS_CATALOG[matchedKey] };
    if (!res.camera && res.rearCamera) res.camera = res.rearCamera;
    return res;
  }

  // 3. Brand-specific heuristics (never generic filler)
  if (bLower.includes('apple') || normKey.includes('iphone')) {
    let chip = 'Apple A-Series Bionic';
    if (normKey.includes('16')) chip = 'Apple A18';
    else if (normKey.includes('15')) chip = 'Apple A16 / A17';
    else if (normKey.includes('14')) chip = 'Apple A15 / A16 Bionic';
    else if (normKey.includes('13')) chip = 'Apple A15 Bionic';
    else if (normKey.includes('12')) chip = 'Apple A14 Bionic';
    else if (normKey.includes('11')) chip = 'Apple A13 Bionic';
    else if (normKey.includes('xs') || normKey.includes('xr')) chip = 'Apple A12 Bionic';
    else if (normKey.includes('x') || normKey.includes('8')) chip = 'Apple A11 Bionic';

    const isTouchId = normKey.includes('se') || normKey.includes('8') || normKey.includes('7') || normKey.includes('6');
    const isPro = normKey.includes('pro');
    return {
      chipset: chip,
      screenType: isPro ? 'Super Retina XDR OLED (ProMotion)' : 'Super Retina XDR OLED',
      rearCamera: isPro ? 'Triple Pro Camera System with Telephoto' : 'Dual Camera System',
      frontCamera: '12MP TrueDepth Camera',
      biometricsType: isTouchId ? 'Touch ID' : 'Face ID',
      hasTrueTone: true
    };
  }

  if (bLower.includes('samsung') || normKey.includes('galaxy')) {
    const isUltra = normKey.includes('ultra');
    const isS = normKey.includes('s2') || normKey.includes('s20') || normKey.includes('s21') || normKey.includes('s22') || normKey.includes('s23') || normKey.includes('s24');
    return {
      chipset: isS ? 'Qualcomm Snapdragon / Samsung Exynos' : 'Octa-Core Processor',
      screenType: isS ? 'Dynamic AMOLED 2X (120Hz)' : 'Super AMOLED Display',
      rearCamera: isUltra ? 'Quad Camera System with Periscope Zoom' : 'Multi-Lens Camera System with OIS',
      frontCamera: 'High-Resolution Selfie Camera',
      biometricsType: isS ? 'Ultrasonic Under-Display Fingerprint' : 'Side / Under-Display Fingerprint',
      hasTrueTone: false
    };
  }

  if (bLower.includes('pixel') || normKey.includes('pixel')) {
    return {
      chipset: 'Google Tensor Processor',
      screenType: 'OLED Display (Smooth Display 120Hz)',
      rearCamera: 'Dual / Triple Pixel Camera System',
      frontCamera: 'Dual PD Selfie Camera',
      biometricsType: 'In-Display Fingerprint & Face Unlock',
      hasTrueTone: false
    };
  }

  // Fallback for other Android brands (Tecno, Infinix, Xiaomi, OnePlus, etc.)
  const isOled = normKey.includes('pro') || normKey.includes('premier') || normKey.includes('ultra') || normKey.includes('vip');
  return {
    chipset: bLower.includes('xiaomi') || bLower.includes('oneplus') ? 'Qualcomm Snapdragon / MediaTek Processor' : 'MediaTek Helio / Dimensity Processor',
    screenType: isOled ? 'AMOLED High-Refresh Display (120Hz)' : 'FHD+ Display',
    rearCamera: 'High-Resolution Multi-Lens Camera with Night Mode',
    frontCamera: 'Clear Selfie Camera with Dual Flash',
    biometricsType: 'Fingerprint Sensor & Face Unlock',
    hasTrueTone: false
  };
}

/**
 * Determines primary biometrics field label and applicability based on device model.
 */
export function getBiometricsConfig(brand, model) {
  const norm = normalizeModelKey(brand, model);
  const isApple = String(brand || '').toLowerCase().includes('apple') || norm.includes('iphone');

  if (isApple) {
    const isOlderTouchId = norm.includes('iphone 8') || norm.includes('iphone 7') || norm.includes('iphone 6') || norm.includes('iphone se');
    if (isOlderTouchId) {
      return {
        primary: 'Touch ID',
        hasFaceId: false,
        hasTouchId: true,
        hasFingerprint: false,
        faceIdApplicable: false,
        touchIdApplicable: true,
        fingerprintApplicable: false,
        label: 'Touch ID Status'
      };
    }
    return {
      primary: 'Face ID',
      hasFaceId: true,
      hasTouchId: false,
      hasFingerprint: false,
      faceIdApplicable: true,
      touchIdApplicable: false,
      fingerprintApplicable: false,
      label: 'Face ID Status'
    };
  }

  return {
    primary: 'Fingerprint Sensor',
    hasFaceId: false,
    hasTouchId: false,
    hasFingerprint: true,
    faceIdApplicable: false,
    touchIdApplicable: false,
    fingerprintApplicable: true,
    label: 'Fingerprint Sensor Status'
  };
}

/**
 * Checks whether True Tone is applicable to this phone model.
 */
export function isTrueToneApplicable(brand, model) {
  const norm = normalizeModelKey(brand, model);
  const isApple = String(brand || '').toLowerCase().includes('apple') || norm.includes('iphone');
  if (!isApple) return false;
  // True Tone introduced in iPhone 8 / 8 Plus / X and later
  const nonTrueTone = ['iphone 7', 'iphone 6', 'iphone 5', 'iphone se (1st gen)'];
  return !nonTrueTone.some(old => norm.includes(old));
}
