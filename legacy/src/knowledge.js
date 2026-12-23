// Authentic Jyotish & Astronomy knowledge synthesized from the 5 ICAS Jyotish Praveena PDFs

export const RASHIS = [
  { id: 0, name: "Mesha", western: "Aries", devanagari: "मेष", symbol: "♈", span: "0°–30°", lord: "Mangala (Mars)", element: "Fire", color: 0xff5a36 },
  { id: 1, name: "Vrishabha", western: "Taurus", devanagari: "वृषभ", symbol: "♉", span: "30°–60°", lord: "Shukra (Venus)", element: "Earth", color: 0x6fcf97 },
  { id: 2, name: "Mithuna", western: "Gemini", devanagari: "मिथुन", symbol: "♊", span: "60°–90°", lord: "Budha (Mercury)", element: "Air", color: 0x56ccf2 },
  { id: 3, name: "Karka", western: "Cancer", devanagari: "कर्क", symbol: "♋", span: "90°–120°", lord: "Chandra (Moon)", element: "Water", color: 0xbbe1fa },
  { id: 4, name: "Simha", western: "Leo", devanagari: "सिंह", symbol: "♌", span: "120°–150°", lord: "Surya (Sun)", element: "Fire", color: 0xffb830 },
  { id: 5, name: "Kanya", western: "Virgo", devanagari: "कन्या", symbol: "♍", span: "150°–180°", lord: "Budha (Mercury)", element: "Earth", color: 0x6fcf97 },
  { id: 6, name: "Tula", western: "Libra", devanagari: "तुला", symbol: "♎", span: "180°–210°", lord: "Shukra (Venus)", element: "Air", color: 0x56ccf2 },
  { id: 7, name: "Vrishchika", western: "Scorpio", devanagari: "वृश्चिक", symbol: "♏", span: "210°–240°", lord: "Mangala (Mars)", element: "Water", color: 0xeb5757 },
  { id: 8, name: "Dhanus", western: "Sagittarius", devanagari: "धनुष", symbol: "♐", span: "240°–270°", lord: "Guru (Jupiter)", element: "Fire", color: 0xf2c94c },
  { id: 9, name: "Makara", western: "Capricorn", devanagari: "मकर", symbol: "♑", span: "270°–300°", lord: "Shani (Saturn)", element: "Earth", color: 0x9b89b3 },
  { id: 10, name: "Kumbha", western: "Aquarius", devanagari: "कुम्भ", symbol: "♒", span: "300°–330°", lord: "Shani (Saturn)", element: "Air", color: 0x4ea8de },
  { id: 11, name: "Meena", western: "Pisces", devanagari: "मीन", symbol: "♓", span: "330°–360°", lord: "Guru (Jupiter)", element: "Water", color: 0x80ffdb }
];

export const GRAHAS = [
  { id: "sun", name: "Surya (Sun)", role: "Aatmakaraka / King", color: 0xffaa22, emissive: 0xff6600, radius: 0.34, orbitR: 2.2, speed: 0.28, exaltRashi: 0, debilRashi: 6 },
  { id: "moon", name: "Chandra (Moon)", role: "Manas / Mind", color: 0xe6f2ff, emissive: 0x88bbff, radius: 0.22, orbitR: 2.8, speed: 0.55, exaltRashi: 1, debilRashi: 7 },
  { id: "mars", name: "Mangala (Mars)", role: "Commander / Dehakaraka", color: 0xff4433, emissive: 0xcc2211, radius: 0.23, orbitR: 3.4, speed: 0.36, exaltRashi: 9, debilRashi: 3 },
  { id: "mercury", name: "Budha (Mercury)", role: "Prince / Intellect", color: 0x44dd88, emissive: 0x118844, radius: 0.20, orbitR: 3.9, speed: 0.48, exaltRashi: 5, debilRashi: 11 },
  { id: "jupiter", name: "Guru (Jupiter)", role: "Preceptor / Jeevakaraka", color: 0xffd166, emissive: 0xcc8800, radius: 0.32, orbitR: 4.5, speed: 0.18, exaltRashi: 3, debilRashi: 9 },
  { id: "venus", name: "Shukra (Venus)", role: "Minister / Luxury (Retrograde Spin)", color: 0xff99dd, emissive: 0xbb44aa, radius: 0.24, orbitR: 5.0, speed: -0.32, exaltRashi: 11, debilRashi: 5 },
  { id: "saturn", name: "Shani (Saturn)", role: "Ayushyakaraka / Karma", color: 0x7799cc, emissive: 0x335588, radius: 0.28, orbitR: 5.5, speed: 0.12, hasRing: true, exaltRashi: 6, debilRashi: 0 }
];

export const CHAPTERS = [
  {
    id: 1,
    title: "Chapter I: The Eye of the Vedas",
    source: "General Astrology Notes 2026 & Classroom v6",
    acharya: "Welcome, apprentice! The eclipse has scattered the Observatory's light. Remember: Jyotisha is one of the six Vedangas—the 'Eye of the Vedas'—illuminating time (Kala) through three great branches: the Skandatrayas.",
    objective: "Awaken the 3 Armillary Rings by matching each Skanda to its cosmic domain.",
    hint: "Siddhanta = Mathematical/Astronomical calculations; Samhita = Mundane/Collective events; Hora = Individual horoscope prediction.",
    type: "skanda_match",
    pairs: [
      { skanda: "Siddhanta", desc: "Astronomical & mathematical calculations of planets", ring: "Outer Ring" },
      { skanda: "Samhita", desc: "Mundane, weather, earthquakes & collective omens", ring: "Ecliptic Ring" },
      { skanda: "Hora", desc: "Individual natal chart (Kundali) & predictive life events", ring: "Inner Ring" }
    ]
  },
  {
    id: 2,
    title: "Chapter II: The Sidereal Shift",
    source: "Astronomy Relevant to Astrology",
    acharya: "Look at the Brass Ecliptic Ring! Western Tropical astrology anchors 0° Aries to the Vernal Equinox, which drifts ~50.29\" per year due to Axial Precession. Vedic Sidereal (Nirayana) astrology corrects this using Ayanamsha (~24°).",
    objective: "Use the Ayanamsha Dial to align the Ecliptic Ring to 24°, then click the planet with Retrograde rotation (Shukra/Venus) in the 3D sky!",
    hint: "Slide the Ayanamsha dial to 24° (between 22° and 26°), then click the pink-glowing planet orbiting in reverse (Shukra / Venus).",
    type: "sidereal_shift"
  },
  {
    id: 3,
    title: "Chapter III: The Five Limbs of Time",
    source: "Mathematical Astrology Complete",
    acharya: "Before casting any Kundali, a Jyotishi reads the Panchanga—the Five Limbs of Time: Vaara, Tithi, Nakshatra, Yoga, and Karana. Each of the 27 Nakshatras spans exactly 13°20' (four Padas of 3°20').",
    objective: "Select the missing 5th Limb of Panchanga, then set the Lunar Nakshatra Arc to 13°20' to lock Chandra's orbit.",
    hint: "The 5 limbs are Vaara, Tithi, Nakshatra, Yoga, and Karana. Each Nakshatra spans 360° ÷ 27 = 13°20'.",
    type: "panchanga"
  },
  {
    id: 4,
    title: "Chapter IV: Thrones of Exaltation",
    source: "Predictive Astrology Notes (Exaltation & Debilitation)",
    acharya: "Now restore the Planetary Dignities (Uchchasthana)! As the classics teach: King Surya draws strength from Mesha (Aries, Mars's military); Mind Chandra finds peace in Vrishabha (Taurus, Venus's comforts); Commander Mangala commands troops in Makara (Capricorn, Saturn's commoners).",
    objective: "Click a Graha button below, then click its Exaltation Rashi plinth in the 3D Observatory!",
    hint: "Surya → Mesha (Aries, ♈) | Chandra → Vrishabha (Taurus, ♉) | Mangala → Makara (Capricorn, ♑).",
    type: "exaltation",
    targets: [
      { grahaId: "sun", label: "Surya (Sun)", rashiIdx: 0, rashiLabel: "Mesha (Aries)" },
      { grahaId: "moon", label: "Chandra (Moon)", rashiIdx: 1, rashiLabel: "Vrishabha (Taurus)" },
      { grahaId: "mars", label: "Mangala (Mars)", rashiIdx: 9, rashiLabel: "Makara (Capricorn)" }
    ]
  },
  {
    id: 5,
    title: "Chapter V: The Great Drishti Alignment",
    source: "Predictive Astrology Notes (Planetary Aspects / Drishti)",
    acharya: "The final trial! Every Graha casts a 7th-house Drishti (sight), but three planets have special aspects tied to life and karma: Guru (Jupiter) casts 5th & 9th; Shani (Saturn) casts 3rd & 10th; Mangala (Mars) casts 4th & 8th. Aim Guru's 5th & 9th Drishti from Mesha (House 1)!",
    objective: "Click the two 3D Rashi Plinths that receive Guru's (Jupiter's) special 5th and 9th Drishti when Guru sits in Mesha (House 1)!",
    hint: "Counting inclusively from Mesha (1): 5th sign is Simha (Leo, House 5) and 9th sign is Dhanus (Sagittarius, House 9)!",
    type: "drishti",
    sourceRashi: 0,
    targetRashis: [4, 8]
  }
];

export const CODEX_ENTRIES = [
  { title: "Skandatrayas (3 Branches)", body: "Jyotish has three pillars: Siddhanta (astronomy & math), Samhita (mundane/collective omens, weather, eclipses), and Hora (individual predictive horoscopy)." },
  { title: "Sidereal vs Tropical & Ayanamsha", body: "Due to Earth's axial precession (~50.29\"/year), the Vernal Equinox drifts backward. Nirayana (Sidereal) astrology subtracts Ayanamsha (~24°) from Sayana (Tropical) longitudes." },
  { title: "Panchanga & 27 Nakshatras", body: "Panchanga = 5 Limbs: Vaara (weekday), Tithi (lunar day, Moon-Sun angle), Nakshatra (lunar mansion), Yoga, Karana. 360° ÷ 27 = 13°20' per Nakshatra (4 Padas × 3°20')." },
  { title: "Exaltation (Uchchasthana)", body: "Sun is exalted in Aries (Mesha), Moon in Taurus (Vrishabha), Mars in Capricorn (Makara), Mercury in Virgo (Kanya), Jupiter in Cancer (Karka), Venus in Pisces (Meena), Saturn in Libra (Tula)." },
  { title: "Special Planetary Drishti", body: "All planets aspect the 7th house from them. Additionally: Mars aspects 4th & 8th; Jupiter aspects 5th & 9th; Saturn aspects 3rd & 10th." }
];
