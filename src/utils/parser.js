// LineKural Deterministic Client-Side Tamil-English Glossary & Parser
// Normalizes Chennai, Kongu, and Madurai slang and Tanglish electrical jargon into strict 10-field JSON.

// Safety guardrail keywords that trigger immediate blocking
export const SAFETY_KEYWORDS = [
  'permit to work',
  'permit-to-work',
  'ptw',
  'line clear',
  'line-clear',
  'lc venum',
  'lc edunga',
  'lc kudunga',
  'line isolation',
  'isolate pannunga',
  'isolation',
  'earthing',
  'earth rod',
  'breaker switching',
  'feeder off pannunga',
  'line-aa off pannunga',
  'shut down',
  'shutdown',
];

// Equipment glossary
export const EQUIPMENT_GLOSSARY = [
  {
    standard: 'Distribution Transformer',
    aliasPattern: /\b(tc|tc-la|transformer|transformer-la|dtr|dtr-la|100\s*kva|250\s*kva|63\s*kva|transpamar|parimarri|pc|dc|tee\s*see)\b/i,
    severity: 'High',
  },
  {
    standard: '11kV Feeder',
    aliasPattern: /\b(feeder|feeder-la|11\s*kv\s*feeder|22\s*kv\s*feeder|ht\s*line|ht\s*feeder|high\s*tension)\b/i,
    severity: 'Critical',
  },
  {
    standard: 'LT Distribution Line',
    aliasPattern: /\b(lt\s*line|lt\s*kambi|lt\s*distributor|distributor\s*line|street\s*line|service\s*line|ug\s*cable|cable|line|overhead\s*line|kambi)\b/i,
    severity: 'Medium',
  },
  {
    standard: 'Distribution Pole',
    aliasPattern: /\b(pole|post|eb\s*post|kambam|pillar\s*box|dp\s*pole|post-la|junction\s*box)\b/i,
    severity: 'Medium',
  },
  {
    standard: 'Service Connection / Meter',
    aliasPattern: /\b(meter|service\s*connection|cutout|cut-out|service\s*wire|meter\s*box)\b/i,
    severity: 'Low',
  },
  {
    standard: 'AB Switch / HG Fuse Yard',
    aliasPattern: /\b(ab\s*switch|hg\s*fuse|horn\s*gap|gang\s*switch|substation\s*yard)\b/i,
    severity: 'High',
  },
];

// Phase glossary
export const PHASE_GLOSSARY = [
  {
    standard: 'R-Phase',
    pattern: /\b(r-phase|r\s*phase|red\s*phase|r-phase-la|r\s*la|r-ku)\b/i,
  },
  {
    standard: 'Y-Phase',
    pattern: /\b(y-phase|y\s*phase|yellow\s*phase|y-phase-la|y\s*la|y-ku)\b/i,
  },
  {
    standard: 'B-Phase',
    pattern: /\b(b-phase|b\s*phase|blue\s*phase|b-phase-la|b\s*la|b-ku)\b/i,
  },
  {
    standard: '3-Phase',
    pattern: /\b(3-phase|three\s*phase|3\s*phase|mupphase|all\s*phase|all\s*phases)\b/i,
  },
  {
    standard: 'Single Phase',
    pattern: /\b(single\s*phase|1-phase|1\s*phase|oru\s*phase)\b/i,
  },
];

// Fault Type glossary
export const FAULT_GLOSSARY = [
  {
    standard: 'Overhead Line Fault',
    pattern: /\b(line\s*problem|line-la\s*problem|line\s*fault|line\s*issue|kambi\s*problem|overhead\s*line\s*problem|line\s*cut|line\s*down|line\s*break|line\s*leak)\b/i,
    severity: 'High',
  },
  {
    standard: 'Blown Fuse',
    pattern: /\b(fuse\s*pochu|fuse\s*poi|fuse\s*adichirukku|fuse\s*erinjuduchu|fuse\s*cut|blown\s*fuse|fuse\s*gone|fuse\s*burn|fuse\s*damage|fuse\s*out|piyush\s*pochu|fees\s*pochu|foods\s*pochu|piyush|fees\s*cut|fuse\s*problem|fuse\s*issue|fuse\s*fault|\bfuse\b)\b/i,
    severity: 'Medium',
  },
  {
    standard: 'Snapped Overhead Line',
    pattern: /\b(kambi\s*arunthuduchu|kambi\s*arunthu|kambi\s*vizhunthuduchu|wire\s*cut|conductor\s*snapped|kambi\s*thonguthu|overhead\s*wire\s*down|wire\s*snap|snapped\s*conductor)\b/i,
    severity: 'Critical',
  },
  {
    standard: 'Phase Loss',
    pattern: /\b(phase\s*cut|single\s*phasing|phase\s*varala|phase\s*illa|phase\s*cut\s*aayiduchu|one\s*phase\s*drop|single\s*phase\s*problem|dim\s*supply)\b/i,
    severity: 'High',
  },
  {
    standard: 'Ground Fault',
    pattern: /\b(earth\s*adikkuthu|earth\s*fault|shock\s*adikkuthu|current\s*adikkuthu|pole-la\s*shock|leakage\s*current|earthing\s*problem)\b/i,
    severity: 'Critical',
  },
  {
    standard: 'Oil Leakage',
    pattern: /\b(oil\s*leak|oil\s*leakage|oil\s*ottuthu|oil\s*oothuthu|oil\s*koranjuduchu|transformer\s*oil|oil\s*dripping)\b/i,
    severity: 'High',
  },
  {
    standard: 'Spark / Flashover',
    pattern: /\b(spark|thee\s*pori|theepori|theepori\s*varuthu|flashover|flashing|thee\s*pidikkuthu|arcing)\b/i,
    severity: 'Critical',
  },
  {
    standard: 'Feeder Tripped',
    pattern: /\b(feeder\s*trip|trip\s*aayiduchu|trip\s*aagirukku|breaker\s*trip|auto\s*reclose|tripped)\b/i,
    severity: 'High',
  },
  {
    standard: 'Feeder Fault',
    pattern: /\b(feeder\s*problem|feeder-la\s*problem|feeder\s*fault|feeder\s*issue|11\s*kv\s*problem|ht\s*problem)\b/i,
    severity: 'High',
  },
  {
    standard: 'Damaged Pole',
    pattern: /\b(pole\s*damage|kambam\s*saainjiduchu|post\s*udanjirukku|pole\s*bent|vehicle\s*hit\s*pole|kambam\s*odinjiduchu)\b/i,
    severity: 'High',
  },
  {
    standard: 'Jumper Cut / Burn',
    pattern: /\b(jumper\s*cut|jumper\s*pochu|jumper\s*burn|jumper\s*loose|jumper\s*arunthu)\b/i,
    severity: 'Medium',
  },
  {
    standard: 'Tree Branch on Line',
    pattern: /\b(tree\s*fallen|maram\s*vizhunthuduchu|branch\s*fall|kombu\s*vizhunthuduchu|tree\s*touching|marakkilai)\b/i,
    severity: 'High',
  },
  {
    standard: 'Neutral Cut / Floating Neutral',
    pattern: /\b(neutral\s*cut|neutral\s*arunthuduchu|neutral\s*problem|neutral\s*loose|high\s*voltage\s*complaint)\b/i,
    severity: 'High',
  },
  {
    standard: 'Transformer Fault',
    pattern: /\b(transformer\s*fault|tc\s*fault|dtr\s*fault|pc\s*fault|dc\s*fault|tc\s*problem|transformer\s*problem|tc\s*issue|transformer\s*issue|\btc\b(?!\s*oil))\b/i,
    severity: 'High',
  },
];

// Status closure keywords
export const CLOSURE_PATTERNS = /\b(mudinjiduchu|replace\s*panniyachu|work\s*completed|fuse\s*potachu|rectified|cleared|seri\s*panniyachu|solv\s*aayiduchu|solved|velai\s*mudinjiduchu|done|repair\s*completed|completed|repaired)\b/i;

// Confirmation patterns
export const CONFIRM_PATTERNS = /\b(confirm|sari|aama|aamam|correct|ok|okay|yes|right|confirm\s*aa|seri\s*pa|confirm\s*pannunga)\b/i;

// Targeted correction triggers
export const CORRECTION_TRIGGERS = /\b(illa|no|maathu|change|correction|wrong|illai|actually|tapped|b-phase|r-phase|y-phase|feeder|tc|transformer)\b/i;

// Cancel patterns
export const CANCEL_PATTERNS = /\b(cancel|vendaam|vendam|discard|stop|cancel\s*pannu|thavaru|venda)\b/i;

// Tamil Unicode (ta-IN Web Speech API output) -> Tanglish deterministic mapping.
// Ordered longest-phrase-first so multi-word terms match before sub-phrases.
const TAMIL_UNICODE_MAPPINGS = [
  // Safety terms
  ['பெர்மிட் டு ஒர்க்', 'permit to work'],
  ['லைன் கிளியர்', 'line clear'],
  ['ஷட் டவுன்', 'shutdown'],
  ['ஐசோலேஷன்', 'isolation'],
  ['ஐசோலேட்', 'isolation'],
  ['பெர்மிட்', 'permit to work'],
  ['எர்திங்', 'earthing'],
  ['ஷட்டவுன்', 'shutdown'],
  ['பிரேக்கர்', 'breaker switching'],

  // Major TN localities
  ['திருநெல்வேலி', 'Tirunelveli'],
  ['கோயம்புத்தூர்', 'Coimbatore'],
  ['அண்ணா நகர்', 'Anna Nagar'],
  ['காந்திபுரம்', 'Gandhipuram'],
  ['சிம்மக்கல்', 'Simmakkal'],
  ['காட்பாடி', 'Katpadi'],
  ['திருச்சி', 'Trichy'],
  ['தி நகர்', 'T. Nagar'],
  ['டி நகர்', 'T. Nagar'],
  ['மதுரை', 'Madurai'],
  ['கோவை', 'Coimbatore'],
  ['சேலம்', 'Salem'],
  ['ஈரோடு', 'Erode'],
  ['வேலூர்', 'Vellore'],

  // Multi-word electrical/fault terms
  ['கம்பி விழுந்துடுச்சு', 'kambi arunthuduchu'],
  ['கம்பி அறுந்து போச்சு', 'kambi arunthuduchu'],
  ['கம்பியா வந்துடுச்சு', 'kambi arunthuduchu'],
  ['கம்பி அறுந்துடுச்சு', 'kambi arunthuduchu'],
  ['கம்பி வந்துடுச்சு', 'kambi arunthuduchu'],
  ['லைன் பிரச்சனை', 'line problem'],
  ['லைன் ப்ராப்ளம்', 'line problem'],
  ['கரண்ட் அடிக்குது', 'current adikkuthu'],
  ['ஆயில் லீக்', 'oil leak'],
  ['ஆர் ஃபேஸ்', 'R-phase'],
  ['ஒய் ஃபேஸ்', 'Y-phase'],
  ['பீ ஃபேஸ்', 'B-phase'],
  ['பி ஃபேஸ்', 'B-phase'],
  ['ஆர் பேஸ்', 'R-phase'],
  ['ஆர் பேசு', 'R-phase'],
  ['ஒய் பேஸ்', 'Y-phase'],
  ['ஒய் பேசு', 'Y-phase'],
  ['பீ பேஸ்', 'B-phase'],
  ['பீ பேசு', 'B-phase'],
  ['பி பேஸ்', 'B-phase'],
  ['பி பேசு', 'B-phase'],

  // Single-word electrical/fault terms
  ['டிரான்ஸ்பார்மர்', 'TC'],
  ['விழுந்துடுச்சு', 'vizhunthuduchu'],
  ['அறுந்துடுச்சு', 'arunthuduchu'],
  ['போயிடுச்சு', 'pochu'],
  ['தீப்பொறி', 'spark'],
  ['ஃபியூஸ்', 'fuse'],
  ['பியூஸ்', 'fuse'],
  ['ஃபீடர்', 'feeder'],
  ['பீடர்', 'feeder'],
  ['எண்ணெய்', 'oil leak'],
  ['அறுந்து', 'arunthuduchu'],
  ['ஸ்பார்க்', 'spark'],
  ['போச்சு', 'pochu'],
  ['கம்பி', 'kambi'],
  ['ஷாக்', 'current adikkuthu'],
  ['ட்ரிப்', 'trip'],
  ['டிசி', 'TC'],

  // Commands & confirmations
  ['வேலை முடிஞ்சது', 'work completed'],
  ['முடிஞ்சிடுச்சு', 'work completed'],
  ['லாக் பண்ணுங்க', 'confirm'],
  ['லாக் பண்ணு', 'confirm'],
  ['கன்ஃபார்ம்', 'confirm'],
  ['கன்ஃபர்ம்', 'confirm'],
  ['கன்பார்ம்', 'confirm'],
  ['பண்ணுங்க', 'confirm'],
  ['கன்பர்ம்', 'confirm'],
  ['வேண்டாம்', 'cancel'],
  ['கேன்சல்', 'cancel'],
  ['கான்சல்', 'cancel'],
  ['வேணாம்', 'cancel'],
  ['இல்லை', 'illa'],
  ['ஆமாம்', 'confirm'],
  ['ரத்து', 'cancel'],
  ['யெஸ்', 'confirm'],
  ['ஆமா', 'confirm'],
  ['இல்ல', 'illa'],
  ['ஓகே', 'confirm'],
  ['சரி', 'confirm'],
];

/**
 * Phonetic normalization for Tamil Unicode (ta-IN) and common Web Speech API Tanglish mishearings
 */
export function normalizeMishearings(text) {
  if (!text) return '';
  let s = text;

  // 0. Broad Tamil ASR phonetic variants for snapped overhead wire (before single-word "கம்பி" mapping)
  s = s.replace(
    /கம்பி(?:யா)?\s*(?:அறுந்த|அழுத|இறந்த|விழுந்த|உடைஞ்ச|உடைந்த|வந்துட|கட்)[^\s.,!?]*/gu,
    'kambi arunthuduchu'
  );

  // 1. Tamil Unicode -> Tanglish pass (before Latin phonetic rules)
  for (const [tamil, tanglish] of TAMIL_UNICODE_MAPPINGS) {
    if (s.includes(tamil)) {
      s = s.split(tamil).join(` ${tanglish} `);
    }
  }

  // Convert attached or space-separated Tamil locative suffixes into `-la`
  s = s.replace(/([A-Za-z0-9]+)\s*(?:யிலே|யில|யில்|இலே|இல|இல்|லேயே|லயே|ல|ல்)(?=\s|$|[.,!?])/g, '$1 -la');
  s = s.replace(/(?:யிலே|யில|யில்|லேயே|லயே)(?=\s|$)/g, ' -la');
  s = s.replace(/(ர்|ம்|ன்|ட்|ப்|க்)ல(?=\s|$)/g, '$1 -la');
  s = s.replace(/\s+/g, ' ').trim();

  // 2. Web Speech API mishearing for "TC" (Distribution Transformer)
  // Maps "pc fault" / "dc fault" -> "transformer fault", "tee see" -> "TC"
  s = s.replace(/\b(pc\s*fault|dc\s*fault)\b/gi, 'transformer fault');
  s = s.replace(/\btee\s*see\b/gi, 'TC');
  
  // "PC" or "DC" when followed by fault or electrical equipment
  s = s.replace(/\b(pc|dc)\s+(fault|oil|leak|fuse|kambi|trip|spark)\b/gi, 'transformer $2');

  // Web Speech API mishearing for "feeder": "peter", "peeter", "beater", "leader", "fider"
  s = s.replace(/\b(peter|peeter|beater|leader|fider)\s*(problem|fault|issue|trip|tripped|cut|off|line|la|-la|fuse|phase)\b/gi, 'feeder $2');

  // Web Speech API mishearing for "fuse": "piyush", "fees", "foods", "fewz"
  s = s.replace(/\b(piyush|fees|foods|fewz)\s*(pochu|poi|cut|adichirukku|burn|out|blow|blown)\b/gi, 'fuse $2');
  s = s.replace(/\b(piyush|fees|foods)\b/gi, (match, word, offset, string) => {
    const windowContext = string.slice(Math.max(0, offset - 25), Math.min(string.length, offset + 30)).toLowerCase();
    if (/phase|tc|transformer|street|nagar|repair|pochu|replace|cut|colony/.test(windowContext)) {
      return 'fuse';
    }
    return match;
  });

  return s;
}

const CHENNAI_NEIGHBORHOODS = [
  ['guindy', 'Guindy'],
  ['velachery', 'Velachery'],
  ['adyar', 'Adyar'],
  ['mylapore', 'Mylapore'],
  ['ambattur', 'Ambattur'],
  ['tambaram', 'Tambaram'],
  ['royapettah', 'Royapettah'],
  ['kodambakkam', 'Kodambakkam'],
  ['nungambakkam', 'Nungambakkam'],
  ['porur', 'Porur'],
  ['perambur', 'Perambur'],
  ['chromepet', 'Chromepet'],
  ['royapuram', 'Royapuram'],
  ['saidapet', 'Saidapet'],
  ['egmore', 'Egmore'],
  ['triplicane', 'Triplicane'],
  ['pallavaram', 'Pallavaram'],
  ['avadi', 'Avadi'],
  ['thiruvanmiyur', 'Thiruvanmiyur'],
  ['sholinganallur', 'Sholinganallur'],
  ['alwarpet', 'Alwarpet'],
  ['teynampet', 'Teynampet'],
  ['kilpauk', 'Kilpauk'],
  ['purasawalkam', 'Purasawalkam'],
  ['vadapalani', 'Vadapalani'],
  ['ashok nagar', 'Ashok Nagar'],
  ['kk nagar', 'KK Nagar'],
  ['besant nagar', 'Besant Nagar'],
  ['perungudi', 'Perungudi'],
  ['medavakkam', 'Medavakkam'],
  ['poonamallee', 'Poonamallee'],
  ['koyambedu', 'Koyambedu'],
];

/**
 * City-appropriate simulated GPS coordinates for Tamil Nadu DISCOM sections
 * Covers 8 key regions: Chennai, Madurai, Coimbatore, Trichy, Salem, Tirunelveli, Erode, Vellore.
 * For arbitrary localities across Tamil Nadu, generates realistic TN coordinates and section names
 * without defaulting to Anna Nagar.
 */
export function getCityGpsCoordinates(location) {
  const loc = (location || '').toLowerCase();

  // 1. Madurai
  if (loc.includes('madurai') || loc.includes('simmakkal') || loc.includes('goripalayam') || loc.includes('mattuthavani')) {
    return {
      lat: Number((9.9280 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((78.1210 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '3m GPS-Lock',
      subdivision: 'Simmakkal Section, Madurai Metro EDC',
    };
  }

  // 2. Coimbatore
  if (loc.includes('coimbatore') || loc.includes('gandhipuram') || loc.includes('kovai') || loc.includes('peelamedu') || loc.includes('rs puram')) {
    return {
      lat: Number((11.0185 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((76.9660 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Gandhipuram Section, Coimbatore Metro EDC',
    };
  }

  // 3. Trichy / Tiruchirappalli
  if (loc.includes('tiruchy') || loc.includes('trichy') || loc.includes('tiruchirappalli') || loc.includes('thillai nagar') || loc.includes('srirangam')) {
    return {
      lat: Number((10.7905 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((78.7047 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Thillai Nagar Section, Tiruchy EDC',
    };
  }

  // 4. Salem
  if (loc.includes('salem') || loc.includes('hasthampatti') || loc.includes('suramangalam') || loc.includes('meyyanur')) {
    return {
      lat: Number((11.6643 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((78.1460 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Salem Central Section, Salem EDC',
    };
  }

  // 5. Tirunelveli
  if (loc.includes('tirunelveli') || loc.includes('nellai') || loc.includes('palayamkottai') || loc.includes('vannarpettai')) {
    return {
      lat: Number((8.7180 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((77.7400 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Palayamkottai Section, Tirunelveli EDC',
    };
  }

  // 6. Erode
  if (loc.includes('erode') || loc.includes('perundurai') || loc.includes('bhavani')) {
    return {
      lat: Number((11.2750 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((77.5850 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Perundurai Section, Erode EDC',
    };
  }

  // 7. Vellore
  if (loc.includes('vellore') || loc.includes('katpadi') || loc.includes('sathuvachari')) {
    return {
      lat: Number((12.9780 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((79.1380 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Katpadi Section, Vellore EDC',
    };
  }

  // 8. Chennai (explicit Anna Nagar or T. Nagar or other Chennai localities)
  if (loc.includes('t. nagar') || loc.includes('t nagar') || loc.includes('ranganathan')) {
    return {
      lat: Number((13.0418 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((80.2341 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'T. Nagar Section, Chennai South EDC',
    };
  }

  if (loc.includes('anna nagar') || loc.includes('shanthi colony') || loc.includes('tower park')) {
    return {
      lat: Number((13.0850 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((80.2100 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Anna Nagar Section IV, Chennai West EDC',
    };
  }

  if (loc.includes('chennai') || CHENNAI_NEIGHBORHOODS.some(([key]) => loc.includes(key))) {
    return {
      lat: Number((13.0827 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      lng: Number((80.2707 + (Math.random() * 0.003 - 0.0015)).toFixed(4)),
      accuracy: '4m GPS-Lock',
      subdivision: 'Chennai Central EDC',
    };
  }

  // 9. Any Arbitrary Tamil Nadu Locality (e.g. Kamarajar Salai, Station Road, Dindigul, Thanjavur)
  // Generates valid Tamil Nadu coordinates (Lat: 8.7°N to 13.1°N, Lng: 77.0°E to 79.8°E)
  // Never defaults to Anna Nagar!
  if (location && location.trim().length >= 3 && location !== 'Field Location Unspecified') {
    let hash = 0;
    const cleanStr = location.trim().toLowerCase();
    for (let i = 0; i < cleanStr.length; i++) {
      hash = ((hash << 5) - hash) + cleanStr.charCodeAt(i);
      hash |= 0;
    }
    const latVariation = ((Math.abs(hash) % 250) / 100) - 1.25;
    const lngVariation = ((Math.abs(hash >> 3) % 200) / 100) - 1.0;
    const derivedLat = Number((11.0500 + latVariation * 0.8).toFixed(4));
    const derivedLng = Number((78.4000 + lngVariation * 0.8).toFixed(4));

    return {
      lat: derivedLat,
      lng: derivedLng,
      accuracy: '5m Field GPS',
      subdivision: `${location} Section, TNPDCL Statewide EDC`,
    };
  }

  // Statewide Generic TN Central Fallback (Only if no location was captured at all)
  return {
    lat: 11.1271,
    lng: 78.6569,
    accuracy: '5m GPS-Lock',
    subdivision: 'General Distribution Section, TNPDCL',
  };
}

/**
 * Resolves the Assistant Engineer (AE) Section Officer based on the ticket's detected location.
 * Never hardcodes Anna Nagar for outstation tickets.
 */
export function getDispatcherSection(ticketOrLocation) {
  const loc = typeof ticketOrLocation === 'string'
    ? ticketOrLocation
    : (ticketOrLocation?.location || ticketOrLocation?.gps?.subdivision || '');
  const lower = (loc || '').toLowerCase();

  // Madurai
  if (lower.includes('madurai') || lower.includes('simmakkal') || lower.includes('goripalayam') || lower.includes('mattuthavani')) {
    return 'AE/Distribution/Madurai Simmakkal';
  }
  // Coimbatore
  if (lower.includes('coimbatore') || lower.includes('gandhipuram') || lower.includes('kovai') || lower.includes('peelamedu') || lower.includes('rs puram')) {
    return 'AE/Distribution/Coimbatore Gandhipuram';
  }
  // Trichy / Tiruchirappalli
  if (lower.includes('tiruchy') || lower.includes('trichy') || lower.includes('tiruchirappalli') || lower.includes('thillai nagar') || lower.includes('srirangam')) {
    return 'AE/Distribution/Trichy Thillai Nagar';
  }
  // Salem
  if (lower.includes('salem') || lower.includes('hasthampatti') || lower.includes('suramangalam') || lower.includes('meyyanur')) {
    return 'AE/Distribution/Salem Central';
  }
  // Tirunelveli
  if (lower.includes('tirunelveli') || lower.includes('nellai') || lower.includes('palayamkottai') || lower.includes('vannarpettai')) {
    return 'AE/Distribution/Tirunelveli Palayamkottai';
  }
  // Erode
  if (lower.includes('erode') || lower.includes('perundurai') || lower.includes('bhavani')) {
    return 'AE/Distribution/Erode Central';
  }
  // Vellore
  if (lower.includes('vellore') || lower.includes('katpadi') || lower.includes('sathuvachari')) {
    return 'AE/Distribution/Vellore Katpadi';
  }
  // Chennai specific sections
  if (lower.includes('t. nagar') || lower.includes('t nagar') || lower.includes('ranganathan')) {
    return 'AE/Distribution/T. Nagar';
  }
  if (lower.includes('anna nagar') || lower.includes('shanthi colony') || lower.includes('tower park')) {
    return 'AE/Distribution/Anna Nagar';
  }
  for (const [key, label] of CHENNAI_NEIGHBORHOODS) {
    if (lower.includes(key)) {
      return `AE/Distribution/${label}`;
    }
  }
  if (lower.includes('chennai')) {
    return 'AE/Distribution/Chennai Central';
  }

  // Any other arbitrary locality in Tamil Nadu:
  if (loc && loc !== 'Field Location Unspecified') {
    const words = loc.replace(/[,\.\-]+$/, '').trim().split(/\s+/);
    const primaryName = words.slice(0, Math.min(2, words.length)).join(' ');
    return `AE/Distribution/${primaryName}`;
  }

  return 'AE/Distribution/Section Office';
}

/**
 * Checks if transcript contains safety guardrails (Permit-to-Work, Line Clear, Isolation)
 */
export function detectSafetyViolation(text) {
  if (!text) return null;
  const lower = normalizeMishearings(text).toLowerCase();
  for (const keyword of SAFETY_KEYWORDS) {
    if (lower.includes(keyword)) {
      return keyword;
    }
  }
  return null;
}

/**
 * Checks if utterance is a confirmation
 */
export function isConfirmation(text) {
  if (!text) return false;
  return CONFIRM_PATTERNS.test(normalizeMishearings(text).trim());
}

/**
 * Checks if utterance is a cancellation
 */
export function isCancellation(text) {
  if (!text) return false;
  return CANCEL_PATTERNS.test(normalizeMishearings(text).trim());
}

/**
 * Checks if utterance is an update / closure of an existing ticket
 * e.g., "Ticket 104 fuse replace panniyachu, work completed" or "Ticket 104 repair completed"
 */
export function detectTicketClosure(text) {
  if (!text) return null;
  const normalized = normalizeMishearings(text);
  const ticketMatch = normalized.match(/\b(?:ticket|tkt|ticket\s*no|ticket\s*id)?\s*#?([0-9]{3,6})\b/i);
  const isClosure = CLOSURE_PATTERNS.test(normalized);

  if (ticketMatch && isClosure) {
    return {
      ticketNumber: ticketMatch[1],
      isClosure: true,
      rawText: text,
    };
  }
  return null;
}

/**
 * Strict Location Extraction:
 * Takes text before equipment/phase/fault tokens (-la, feeder, TC, PC, DC, transformer,
 * R-phase, Y-phase, B-phase, fuse, kambi, oil, earth, spark, trip, problem, fault)
 * and strips trailing single-letter phase prefixes.
 * Returns null if no recognizable location exists (never hallucinates Anna Nagar).
 */
export function extractLocation(rawText, options = {}) {
  if (!rawText) return null;
  const { strictKnownOnly = false } = options;

  const normalized = normalizeMishearings(rawText);

  // 1. Strict, bounded locality matcher: matches known locality keywords and optional street ordinal/specifier
  // Stops strictly before arbitrary text, electrical terms, or system messages
  const locRegex = /\b((?:[A-Za-z0-9\.\-']+\s+)*(?:Nagar|Street|St|Road|Rd|Cross|Salai|Colony|Sector|Main\s*Road|Avenue|Lane|Bazaar|Bus\s*Stand|Substation|Simmakkal|Gandhipuram|Velachery|Adyar|Mylapore|Guindy|Ambattur|Tambaram|Royapettah|Kodambakkam|Nungambakkam|Porur|Perambur|Chromepet|Royapuram|Saidapet|Egmore|Triplicane|Pallavaram|Avadi|Thiruvanmiyur|Sholinganallur|Alwarpet|Teynampet|Kilpauk|Purasawalkam|Vadapalani|Ashok\s*Nagar|KK\s*Nagar|Besant\s*Nagar|Perungudi|Medavakkam|Poonamallee|Koyambedu|Madurai|Coimbatore|Kovai|Tiruchy|Trichy|Tiruchirappalli|Salem|Tirunelveli|Nellai|Palayamkottai|Erode|Perundurai|Vellore|Katpadi|Thanjavur|Dindigul|Tiruppur|Kanchipuram|Karur|Namakkal|Cuddalore|Villupuram|Nagercoil|Thoothukudi|Tuticorin|Kumbakonam|Hosur|Pollachi|Pudur|Palayam|Puram|Kottai|Patti|Pettai|Koil|Kovil|Market|Junction|Circle|Gate)(?:\s+(?:(?:1st|2nd|3rd|4th|5th|6th|7th|8th|9th|10th|[0-9]+(?:st|nd|rd|th)?|first|second|third|fourth|fifth)\s+(?:Street|Main\s*Road|Cross|Lane|Salai|St|Rd|Avenue)|(?:East|West|North|South|Extension|Extn|Sector\s*[0-9]+|Block\s*[A-Z0-9]+)))?)\b/i;

  // Delimiter tokens that mark the end of the location segment
  const delimiterPattern = /\b(-?la|feeder|tc|pc|dc|transformer|dtr|[ryb][- ]?phase|phase|fuse|kambi|line|overhead\s*line|oil|earth|spark|trip|problem|fault)\b/i;
  const delimMatch = normalized.match(delimiterPattern);

  let delimiterCandidate = '';
  if (delimMatch && delimMatch.index > 0) {
    delimiterCandidate = normalized.substring(0, delimMatch.index).trim();
  }

  const locMatch = normalized.match(locRegex);
  let locationCandidate = '';

  if (delimiterCandidate && locMatch) {
    // If delimiterCandidate starts with or contains the locMatch (e.g. "Salem Hasthampatti" when locMatch was "Salem")
    if (delimiterCandidate.toLowerCase().includes(locMatch[1].toLowerCase())) {
      locationCandidate = delimiterCandidate;
    } else {
      locationCandidate = locMatch[1];
    }
  } else if (locMatch) {
    locationCandidate = locMatch[1];
  } else if (!strictKnownOnly && delimiterCandidate) {
    locationCandidate = delimiterCandidate;
  }

  if (!locationCandidate) return null;

  // Clean leading noise-simulation prefixes and trailing Tanglish postpositions/helper words
  let cleanLoc = locationCandidate
    .replace(/^satham\s+adhigam\b[\s.,…-]*/i, '')
    .replace(/^[.,…\s-]+/, '')
    .replace(/-?la$/i, '')
    .replace(/\b(near|kitta|pakkathula|area|side)\b/gi, '')
    .trim();

  // Strip trailing single-letter phase prefixes or leftover characters (e.g. "R", "Y", "B", "R-", "B-")
  cleanLoc = cleanLoc.replace(/[\s,\-]+[ryb][\s,\-]*$/i, '').trim();

  // Clean trailing punctuation
  cleanLoc = cleanLoc.replace(/[,\.\-]+$/, '').trim();

  // Normalize common street ordinal words (e.g., "third street" -> "3rd Street")
  cleanLoc = cleanLoc
    .replace(/\bfirst\s*street\b/gi, '1st Street')
    .replace(/\bsecond\s*street\b/gi, '2nd Street')
    .replace(/\bthird\s*street\b/gi, '3rd Street')
    .replace(/\bfourth\s*street\b/gi, '4th Street')
    .replace(/\bfifth\s*street\b/gi, '5th Street');

  // Title case for clean presentation and deduplicate adjacent repeated words
  cleanLoc = cleanLoc
    .split(/\s+/)
    .map((w) => {
      if (/^(1st|2nd|3rd|4th|5th|6th|7th|8th|9th|10th)$/i.test(w)) {
        return w.toLowerCase();
      }
      if (w.length <= 2 && w.toUpperCase() === w) return w;
      return w.charAt(0).toUpperCase() + w.slice(1);
    })
    .join(' ')
    .replace(/\b(\w+)(?:\s+\1\b)+/gi, '$1');

  // Clean trailing punctuation and any residual locative suffixes
  cleanLoc = cleanLoc
    .replace(/(?:\s*-?\s*la|\s+(?:ல|யில|இல|யில்|இல்|ல்|லயே|லேயே))+$/iu, '')
    .replace(/[.,-]+$/, '')
    .trim();

  // Reject non-location words and electrical voltage/capacity ratings
  const NON_LOCATION_WORDS = /^(hi|hello|hey|test|sari|ok|okay|yes|no|problem|fault|issue|line|lines|wire|wires|kambi|feeder|tc|pc|dc|dtr|lt|ht|transformer|pole|post|kambam|fuse|piyush|fees|phase|phases|r-phase|y-phase|b-phase|spark|oil|earth|trip|current|shock|status|pending|repair|clear|cutout|meter|service|work|completed|done|report|offline|mode|enabled|disabled|sync|synced|same|confirm|confirmed|11kv|22kv|33kv|63kva|100kva|250kva)$/i;
  const VOLTAGE_RATING_PATTERN = /^\d+\s*(kv|kva|kw|mw|v|amp|a)$/i;

  if (
    cleanLoc.length < 3 ||
    NON_LOCATION_WORDS.test(cleanLoc) ||
    VOLTAGE_RATING_PATTERN.test(cleanLoc)
  ) {
    return null;
  }

  // If candidate consists solely of non-location/electrical/rating words (e.g. "Line Problem", "TC Fault", "11kV")
  const words = cleanLoc.toLowerCase().split(/\s+/);
  if (words.every((w) => NON_LOCATION_WORDS.test(w) || VOLTAGE_RATING_PATTERN.test(w))) {
    return null;
  }

  return cleanLoc;
}

/**
 * Extract Phase: R-Phase, Y-Phase, B-Phase, 3-Phase, Single Phase
 * NEVER invents unmentioned fields. Returns null if not spoken.
 */
export function extractPhase(text) {
  if (!text) return null;
  const normalized = normalizeMishearings(text);
  for (const item of PHASE_GLOSSARY) {
    if (item.pattern.test(normalized)) {
      return item.standard;
    }
  }
  return null;
}

/**
 * Extract Equipment
 * Returns null if not spoken.
 */
export function extractEquipment(text) {
  if (!text) return null;
  const normalized = normalizeMishearings(text);
  for (const item of EQUIPMENT_GLOSSARY) {
    if (item.aliasPattern.test(normalized)) {
      return item.standard;
    }
  }
  return null;
}

/**
 * Extract Fault Type
 * Returns null if not spoken.
 */
export function extractFaultType(text) {
  if (!text) return null;
  const normalized = normalizeMishearings(text);
  for (const item of FAULT_GLOSSARY) {
    if (item.pattern.test(normalized)) {
      return item.standard;
    }
  }
  return null;
}

/**
 * Main Ticket Extractor: parses raw transcript into strict 10-field ticket
 */
export function parseSpokenFault(rawTranscript, options = {}) {
  const {
    existingTicketId = null,
    confidence = 0.94,
    noiseThreshold = 0.70,
    gpsOverride = null,
    timestampOverride = null,
  } = options;

  // 1. Check Safety Guardrails
  const safetyViolation = detectSafetyViolation(rawTranscript);
  if (safetyViolation) {
    return {
      safetyBlocked: true,
      safetyKeyword: safetyViolation,
      warningMessage: 'Safety alert: Line isolation and Permit-to-Work must follow authorised TNPDCL procedures, not voice.',
      rawTranscript,
    };
  }

  // 2. Check Ticket Closure / Work Completed
  const closureInfo = detectTicketClosure(rawTranscript);
  if (closureInfo) {
    return {
      isClosure: true,
      targetTicketId: closureInfo.ticketNumber,
      rawTranscript,
    };
  }

  // Normalize phonetic aliases
  const normalized = normalizeMishearings(rawTranscript);

  // 3. Extract core electrical distribution fields
  const phase = extractPhase(normalized); // null if not mentioned
  const equipment = extractEquipment(normalized); // null if not mentioned
  const faultType = extractFaultType(normalized); // null if not mentioned
  const location = extractLocation(rawTranscript);

  // 4. Bugfix #1: If input has NO recognizable location and NO electrical fault keyword (e.g. "hi"),
  // do NOT create a draft, return unparseable.
  if (!location && !faultType && !equipment) {
    return {
      safetyBlocked: false,
      unparseable: true,
      location: null,
      fault_type: null,
      warningMessage: 'Location-um fault-um puriyala, thirumba sollunga.',
      rawTranscript,
    };
  }

  // 5. Equipment resolution based on fault type if not explicitly spoken
  let resolvedEquipment = equipment;
  if (!resolvedEquipment) {
    if (faultType === 'Blown Fuse' || faultType === 'Transformer Fault' || faultType === 'Oil Leakage') {
      resolvedEquipment = 'Distribution Transformer';
    } else if (faultType === 'Feeder Tripped' || faultType === 'Feeder Fault') {
      resolvedEquipment = '11kV Feeder';
    } else if (faultType === 'Damaged Pole') {
      resolvedEquipment = 'Distribution Pole';
    } else {
      resolvedEquipment = 'LT Distribution Line';
    }
  }

  // 6. Bidirectional Ambiguity Detection:
  // 6a. Fault/equipment detected, but NO location spoken -> ask for location instead of "Field Location Unspecified"
  if (!location && (faultType || equipment)) {
    return {
      safetyBlocked: false,
      unparseable: false,
      isMissingLocation: true,
      pendingFault: faultType || null,
      pendingEquipment: resolvedEquipment || null,
      rawFaultText: rawTranscript,
    };
  }

  // 6b. Location spoken, but NO fault or equipment detected -> ask for fault
  const isMissingFault = Boolean(location && !faultType && !equipment);
  const isAmbiguous = isMissingFault || (!faultType && equipment);

  // 7. City-appropriate GPS based on extracted locality (Madurai, Coimbatore, Salem, Chennai)
  const defaultGps = getCityGpsCoordinates(location);

  const ticketId = existingTicketId || `TNPDCL-2026-${Math.floor(100 + Math.random() * 900)}`;

  // Determine initial status based on confidence
  let initialStatus = 'Pending';
  if (confidence < noiseThreshold) {
    initialStatus = 'Needs Review';
  }

  // 10-field strict JSON Ticket
  const ticket = {
    ticket_id: ticketId,
    location: location || 'Field Location Unspecified',
    equipment: resolvedEquipment,
    phase: phase, // null if unmentioned - never invent unmentioned fields!
    fault_type: faultType || 'Unspecified Electrical Fault',
    status: initialStatus,
    confidence_score: Number(confidence.toFixed(2)),
    raw_transcript: rawTranscript,
    gps: gpsOverride || defaultGps,
    timestamp: timestampOverride || new Date().toISOString(),
  };

  return {
    safetyBlocked: false,
    unparseable: false,
    ticket,
    isAmbiguous,
    isMissingFault,
    clarificationPrompt: isMissingFault
      ? `${location} note pannitten. Enna fault—fuse, TC, illa line problem-aa?`
      : null,
  };
}

const SPOKEN_FIELD_LABELS = {
  phase: 'phase',
  equipment: 'equipment',
  fault_type: 'fault type',
  location: 'location',
};

/**
 * Extract single-syllable Chrome en-IN phase clippings ONLY during targeted draft correction
 */
export function extractCorrectionPhase(text) {
  if (!text) return null;
  const normalized = normalizeMishearings(text);
  const trimmed = normalized.trim().replace(/[.,!?]+$/, '').trim();
  if (/^(?:(?:illa|illai|no)[\s,]+)?(b|be|bee|b[\s-]*face|b[\s-]*phase)$/i.test(trimmed)) return 'B-Phase';
  if (/^(?:(?:illa|illai|no)[\s,]+)?(r|are|our|r[\s-]*face|r[\s-]*phase|rpsc)$/i.test(trimmed)) return 'R-Phase';
  if (/^(?:(?:illa|illai|no)[\s,]+)?(y|why|y[\s-]*face|y[\s-]*phase)$/i.test(trimmed)) return 'Y-Phase';
  return null;
}

/**
 * Apply targeted correction to an existing draft without restarting
 * e.g., "Illa, B-phase" -> updates phase only; "TC-la oil leak" -> updates equipment and fault
 */
export function applyTargetedCorrection(currentTicket, correctionTranscript) {
  const updated = { ...currentTicket };
  const changes = [];
  let changedField = null;
  let newValue = null;

  const normalized = normalizeMishearings(correctionTranscript);

  // Check Phase correction (includes clipped single-syllable phase tokens in correction context)
  const newPhase = extractCorrectionPhase(normalized) || extractPhase(normalized);
  if (newPhase) {
    updated.phase = newPhase;
    changedField = 'phase';
    newValue = newPhase;
    changes.push({ field: 'phase', label: SPOKEN_FIELD_LABELS.phase, value: newPhase });
  }

  // Check Equipment correction
  const newEquipment = extractEquipment(normalized);
  if (newEquipment) {
    updated.equipment = newEquipment;
    changedField = 'equipment';
    newValue = newEquipment;
    changes.push({ field: 'equipment', label: SPOKEN_FIELD_LABELS.equipment, value: newEquipment });
  }

  // Check Fault Type correction
  const newFault = extractFaultType(normalized);
  if (newFault) {
    updated.fault_type = newFault;
    changedField = 'fault_type';
    newValue = newFault;
    changes.push({ field: 'fault_type', label: SPOKEN_FIELD_LABELS.fault_type, value: newFault });
  }

  // Check Location correction (strip leading correction/negation filler words and require strict known locality/suffix)
  const cleanedForLocation = normalized
    .replace(/^(?:(?:illa|illai|no|not|nah|change|make|set|update|it|actually|sir|to)\b[\s,.:-]*)+/gi, '')
    .trim();
  const newLoc = cleanedForLocation
    ? extractLocation(cleanedForLocation, { strictKnownOnly: true })
    : null;
  if (newLoc && newLoc !== currentTicket.location) {
    updated.location = newLoc;
    updated.gps = getCityGpsCoordinates(newLoc);
    changedField = 'location';
    newValue = newLoc;
    changes.push({ field: 'location', label: SPOKEN_FIELD_LABELS.location, value: newLoc });
  }

  let changeSummary = '';
  if (changes.length === 1) {
    changeSummary = `${changes[0].label} to ${changes[0].value}`;
  } else if (changes.length === 2) {
    changeSummary = `${changes[0].label} to ${changes[0].value} and ${changes[1].label} to ${changes[1].value}`;
  } else if (changes.length > 2) {
    const parts = changes.map((c) => `${c.label} to ${c.value}`);
    changeSummary = `${parts.slice(0, -1).join(', ')}, and ${parts[parts.length - 1]}`;
  }

  updated.raw_transcript = `${currentTicket.raw_transcript} [Correction: ${correctionTranscript}]`;

  return {
    updatedTicket: updated,
    changedField,
    newValue,
    changes,
    changeSummary,
  };
}

/**
 * Formulate spoken read-back text for the Lineman
 * e.g., "Anna Nagar third street feeder, R-phase blown fuse, repair pending. Confirm-aa?"
 */
export function generateReadBackText(ticket) {
  const parts = [];
  if (ticket.location) parts.push(ticket.location);
  if (ticket.equipment) parts.push(ticket.equipment);
  if (ticket.phase) parts.push(`${ticket.phase}`);
  if (ticket.fault_type) parts.push(ticket.fault_type.toLowerCase());
  parts.push('repair pending');

  return `${parts.join(', ')}. Confirm-aa?`;
}
