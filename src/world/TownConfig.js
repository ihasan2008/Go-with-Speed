export const TOWNS = [
  {
    id: 'dhaka',
    name: 'Dhaka Metro',
    subtitle: 'Modern skyline, busy avenues & Hatirjheel bay',
    price: 0,
    requiredLevel: 1,
    accent: '#f59e0b',
    groundColor: 0xe6f0e4,
    waterColor: 0x0e4f78,
    hillColor: 0x2c4232,
    buildingTint: 0xffffff,
    treeTint: 0xffffff,
    skyTint: 0x000000,
    fogScale: 1.0,
    speedBonus: 1.0,
    trafficDensity: 'high',
    districts: {
      waterfront: 'Hatirjheel Bay',
      drift: 'Purbachal Drift',
      racing: 'Dhaka Circuit',
      highway: 'Airport Flyover',
      industrial: 'Tejgaon Industrial',
      residential: 'Dhanmondi',
      downtown: 'Motijheel Core',
    },
    levelZones: [
      { x: 0, z: 95, label: 'Motijheel Circle' },
      { x: -100, z: 100, label: 'Dhanmondi Plaza' },
      { x: 0, z: -205, label: 'Hatirjheel Pier' },
      { x: 152, z: 10, label: 'Dhaka Circuit Gate' },
      { x: 188, z: -188, label: 'Purbachal Drift Ring' },
      { x: -100, z: -100, label: 'Tejgaon Depot' },
      { x: 80, z: 210, label: 'Airport Flyover' },
    ],
    points: [
      { x: 0, z: 24, value: 80, xp: 45, coins: 35 },
      { x: -60, z: 0, value: 90, xp: 50, coins: 40 },
      { x: 60, z: 0, value: 90, xp: 50, coins: 40 },
      { x: -100, z: -20, value: 100, xp: 55, coins: 45 },
      { x: 100, z: -70, value: 100, xp: 55, coins: 45 },
      { x: -140, z: 210, value: 120, xp: 65, coins: 55 },
      { x: 150, z: 210, value: 120, xp: 65, coins: 55 },
      { x: 264, z: 60, value: 140, xp: 75, coins: 60 },
      { x: -70, z: -210, value: 110, xp: 60, coins: 50 },
    ],
    svg: `
      <svg viewBox="0 0 280 96" class="town-preview-svg" aria-hidden="true">
        <defs>
          <linearGradient id="tk-dhaka" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#1e3a5f"/>
            <stop offset="65%" stop-color="#3b5e7c"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
        </defs>
        <rect width="280" height="96" fill="url(#tk-dhaka)"/>
        <rect x="0" y="74" width="280" height="22" fill="#0f172a"/>
        <rect x="18" y="34" width="22" height="40" fill="#1e293b"/>
        <rect x="44" y="20" width="26" height="54" fill="#0f172a"/>
        <rect x="76" y="42" width="18" height="32" fill="#334155"/>
        <rect x="98" y="14" width="30" height="60" fill="#111827"/>
        <line x1="113" y1="4" x2="113" y2="14" stroke="#f59e0b" stroke-width="2"/>
        <rect x="134" y="30" width="24" height="44" fill="#1f2937"/>
        <rect x="164" y="24" width="28" height="50" fill="#0f172a"/>
        <rect x="198" y="38" width="22" height="36" fill="#334155"/>
        <rect x="226" y="28" width="34" height="46" fill="#1e293b"/>
        <line x1="0" y1="85" x2="280" y2="85" stroke="#fbbf24" stroke-width="2" stroke-dasharray="14 10"/>
      </svg>
    `,
  },
  {
    id: 'chittagong',
    name: 'Chittagong Port Bay',
    subtitle: 'Coastal harbor, container port & lighthouse highway',
    price: 1000,
    requiredLevel: 2,
    accent: '#06b6d4',
    groundColor: 0xcbe3df,
    waterColor: 0x0b648f,
    hillColor: 0x2f4d43,
    buildingTint: 0xdbeafe,
    treeTint: 0xdcfce7,
    skyTint: 0x0c4a6e,
    fogScale: 1.05,
    speedBonus: 1.15,
    trafficDensity: 'medium',
    districts: {
      waterfront: 'Patenga Shore',
      drift: 'Karnaphuli Ring',
      racing: 'Port Circuit',
      highway: 'Marine Flyover',
      industrial: 'Chittagong Port',
      residential: 'Nasirabad',
      downtown: 'Agrabad Center',
    },
    levelZones: [
      { x: -100, z: -210, label: 'Patenga Lighthouse' },
      { x: 0, z: 0, label: 'Agrabad Square' },
      { x: -205, z: -120, label: 'Port Container Gate' },
      { x: 210, z: 210, label: 'Marine Highway' },
      { x: 264, z: 20, label: 'Bay Track Bend' },
      { x: 188, z: -188, label: 'Karnaphuli Ring' },
    ],
    points: [
      { x: 30, z: -210, value: 110, xp: 60, coins: 50 },
      { x: -120, z: -210, value: 120, xp: 65, coins: 55 },
      { x: 0, z: -60, value: 100, xp: 55, coins: 45 },
      { x: -100, z: 60, value: 110, xp: 60, coins: 50 },
      { x: 100, z: 40, value: 120, xp: 65, coins: 55 },
      { x: 40, z: 210, value: 140, xp: 75, coins: 65 },
      { x: 264, z: -40, value: 150, xp: 80, coins: 70 },
      { x: 152, z: 95, value: 135, xp: 70, coins: 60 },
    ],
    svg: `
      <svg viewBox="0 0 280 96" class="town-preview-svg" aria-hidden="true">
        <defs>
          <linearGradient id="tk-ctg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0f3d5e"/>
            <stop offset="58%" stop-color="#0284c7"/>
            <stop offset="100%" stop-color="#38bdf8"/>
          </linearGradient>
        </defs>
        <rect width="280" height="96" fill="url(#tk-ctg)"/>
        <rect x="0" y="64" width="280" height="32" fill="#075985"/>
        <rect x="0" y="76" width="280" height="20" fill="#0f172a"/>
        <rect x="28" y="38" width="46" height="26" fill="#334155"/>
        <rect x="82" y="28" width="12" height="36" fill="#e2e8f0"/>
        <rect x="80" y="42" width="16" height="6" fill="#ef4444"/>
        <circle cx="88" cy="24" r="5" fill="#fef08a"/>
        <rect x="130" y="46" width="38" height="18" fill="#ea580c"/>
        <rect x="172" y="40" width="34" height="24" fill="#0284c7"/>
        <line x1="220" y1="64" x2="246" y2="18" stroke="#f59e0b" stroke-width="3"/>
        <line x1="246" y1="18" x2="272" y2="26" stroke="#f59e0b" stroke-width="2.5"/>
        <line x1="0" y1="86" x2="280" y2="86" stroke="#67e8f9" stroke-width="2" stroke-dasharray="14 10"/>
      </svg>
    `,
  },
  {
    id: 'sylhet',
    name: 'Sylhet Tea Hills',
    subtitle: 'Emerald valleys, misty ridges & scenic hill roads',
    price: 2200,
    requiredLevel: 3,
    accent: '#10b981',
    groundColor: 0xbaf5c4,
    waterColor: 0x0e5e6f,
    hillColor: 0x1e4d2e,
    buildingTint: 0xecfdf5,
    treeTint: 0xa7f3d0,
    skyTint: 0x064e3b,
    fogScale: 1.28,
    speedBonus: 1.3,
    trafficDensity: 'low',
    districts: {
      waterfront: 'Surma Riverbank',
      drift: 'Jaflong Drift',
      racing: 'Valley Circuit',
      highway: 'Tea Ridge Road',
      industrial: 'Tea Estate Mill',
      residential: 'Amberkhana',
      downtown: 'Zindabazar',
    },
    levelZones: [
      { x: 0, z: 140, label: 'Zindabazar Gate' },
      { x: -160, z: 60, label: 'Amberkhana Hills' },
      { x: -180, z: -180, label: 'Tea Estate Overlook' },
      { x: 100, z: -210, label: 'Surma Promenade' },
      { x: 188, z: -188, label: 'Jaflong Drift' },
      { x: 208, z: 126, label: 'Valley Hairpin' },
    ],
    points: [
      { x: -50, z: 100, value: 130, xp: 70, coins: 60 },
      { x: 50, z: -100, value: 140, xp: 75, coins: 65 },
      { x: -210, z: 10, value: 150, xp: 80, coins: 70 },
      { x: 10, z: 210, value: 160, xp: 85, coins: 75 },
      { x: 180, z: 210, value: 165, xp: 90, coins: 80 },
      { x: 264, z: -20, value: 175, xp: 95, coins: 85 },
      { x: 160, z: -170, value: 170, xp: 90, coins: 80 },
      { x: -40, z: -210, value: 150, xp: 80, coins: 70 },
    ],
    svg: `
      <svg viewBox="0 0 280 96" class="town-preview-svg" aria-hidden="true">
        <defs>
          <linearGradient id="tk-syl" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#064e3b"/>
            <stop offset="60%" stop-color="#10b981"/>
            <stop offset="100%" stop-color="#6ee7b7"/>
          </linearGradient>
        </defs>
        <rect width="280" height="96" fill="url(#tk-syl)"/>
        <path d="M0 72 Q65 24 140 58 T280 42 L280 96 L0 96 Z" fill="#166534"/>
        <path d="M0 82 Q90 42 175 68 T280 56 L280 96 L0 96 Z" fill="#14532d"/>
        <rect x="0" y="76" width="280" height="20" fill="#0f172a"/>
        <line x1="0" y1="86" x2="280" y2="86" stroke="#34d399" stroke-width="2" stroke-dasharray="14 10"/>
      </svg>
    `,
  },
  {
    id: 'coxs',
    name: "Cox's Marine Drive",
    subtitle: 'Sunlit beach highway, turquoise sea & resort strip',
    price: 3800,
    requiredLevel: 5,
    accent: '#38bdf8',
    groundColor: 0xf7e1b5,
    waterColor: 0x06b6d4,
    hillColor: 0x3b6e52,
    buildingTint: 0xfef3c7,
    treeTint: 0xd9f99d,
    skyTint: 0x0369a1,
    fogScale: 0.88,
    speedBonus: 1.5,
    trafficDensity: 'medium',
    districts: {
      waterfront: 'Inani Beach',
      drift: 'Laboni Drift Pad',
      racing: 'Ocean Circuit',
      highway: 'Marine Drive',
      industrial: 'Harbor Pier',
      residential: 'Himchari',
      downtown: 'Kolatoli Strip',
    },
    levelZones: [
      { x: 0, z: -210, label: 'Inani Beachfront' },
      { x: 100, z: 210, label: 'Marine Drive Sprint' },
      { x: -160, z: 210, label: 'Kolatoli Overpass' },
      { x: 264, z: 75, label: 'Ocean Circuit Apex' },
      { x: 188, z: -188, label: 'Laboni Drift Pad' },
      { x: 0, z: 0, label: 'Sunset Resort Plaza' },
    ],
    points: [
      { x: -110, z: -210, value: 180, xp: 95, coins: 85 },
      { x: 105, z: -210, value: 185, xp: 100, coins: 90 },
      { x: -60, z: 210, value: 190, xp: 105, coins: 95 },
      { x: 140, z: 210, value: 200, xp: 110, coins: 100 },
      { x: 152, z: -20, value: 210, xp: 115, coins: 105 },
      { x: 264, z: -10, value: 220, xp: 120, coins: 110 },
      { x: 0, z: 65, value: 175, xp: 95, coins: 85 },
      { x: -100, z: -40, value: 180, xp: 95, coins: 85 },
    ],
    svg: `
      <svg viewBox="0 0 280 96" class="town-preview-svg" aria-hidden="true">
        <defs>
          <linearGradient id="tk-cox" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0284c7"/>
            <stop offset="55%" stop-color="#38bdf8"/>
            <stop offset="100%" stop-color="#fde68a"/>
          </linearGradient>
        </defs>
        <rect width="280" height="96" fill="url(#tk-cox)"/>
        <circle cx="222" cy="30" r="16" fill="#fef08a"/>
        <rect x="0" y="54" width="280" height="22" fill="#06b6d4"/>
        <rect x="0" y="68" width="280" height="10" fill="#d6b984"/>
        <rect x="0" y="76" width="280" height="20" fill="#0f172a"/>
        <line x1="0" y1="86" x2="280" y2="86" stroke="#fde047" stroke-width="2" stroke-dasharray="14 10"/>
      </svg>
    `,
  },
];

export function getTownConfig(townId) {
  return TOWNS.find((t) => t.id === townId) || TOWNS[0];
}
