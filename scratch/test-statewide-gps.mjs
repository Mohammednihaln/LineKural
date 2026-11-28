import { 
  parseSpokenFault, 
  getDispatcherSection,
  isConfirmation,
  isCancellation,
  applyTargetedCorrection
} from '../src/utils/parser.js';

console.log('=== TEST 1: 8 TAMIL NADU CITIES/DISTRICTS LOOKUP ===');

const testCases = [
  { input: 'Anna Nagar third street feeder-la R-phase fuse pochu', expectedLoc: 'Anna Nagar 3rd Street', cityKey: 'anna nagar', expectedOfficer: 'AE/Distribution/Anna Nagar' },
  { input: 'Madurai Simmakkal TC-la oil leak', expectedLoc: 'Madurai Simmakkal', cityKey: 'madurai', expectedOfficer: 'AE/Distribution/Madurai Simmakkal' },
  { input: 'Coimbatore Gandhipuram kambi arunthuduchu', expectedLoc: 'Coimbatore Gandhipuram', cityKey: 'coimbatore', expectedOfficer: 'AE/Distribution/Coimbatore Gandhipuram' },
  { input: 'Trichy Thillai Nagar spark adikkuthu', expectedLoc: 'Trichy Thillai Nagar', cityKey: 'tiruchy', expectedOfficer: 'AE/Distribution/Trichy Thillai Nagar' },
  { input: 'Salem Hasthampatti feeder trip aayiduchu', expectedLoc: 'Salem Hasthampatti', cityKey: 'salem', expectedOfficer: 'AE/Distribution/Salem Central' },
  { input: 'Tirunelveli Palayamkottai fuse pochu', expectedLoc: 'Tirunelveli Palayamkottai', cityKey: 'tirunelveli', expectedOfficer: 'AE/Distribution/Tirunelveli Palayamkottai' },
  { input: 'Erode Perundurai line problem', expectedLoc: 'Erode Perundurai', cityKey: 'erode', expectedOfficer: 'AE/Distribution/Erode Central' },
  { input: 'Vellore Katpadi TC-la spark adikkuthu', expectedLoc: 'Vellore Katpadi', cityKey: 'vellore', expectedOfficer: 'AE/Distribution/Vellore Katpadi' },
];

let allPassed = true;

for (const tc of testCases) {
  const parsed = parseSpokenFault(tc.input);
  const loc = parsed.ticket.location;
  const gps = parsed.ticket.gps;
  const officer = getDispatcherSection(parsed.ticket);

  const locMatch = loc === tc.expectedLoc;
  const sectionHasKey = gps.subdivision.toLowerCase().includes(tc.cityKey) || gps.subdivision.toLowerCase().includes(tc.expectedLoc.toLowerCase());
  const officerMatch = officer === tc.expectedOfficer;

  console.log(`Input: "${tc.input}"`);
  console.log(`  -> Location: "${loc}" [${locMatch ? 'PASS' : 'FAIL'}]`);
  console.log(`  -> GPS: (${gps.lat}, ${gps.lng}) - ${gps.subdivision} [${sectionHasKey ? 'PASS' : 'FAIL'}]`);
  console.log(`  -> Officer: "${officer}" [${officerMatch ? 'PASS' : 'FAIL'}]`);

  if (!locMatch || !sectionHasKey || !officerMatch) {
    allPassed = false;
  }
}

console.log('\n=== TEST 2: ARBITRARY SPOKEN LOCALITY (NO ANNA NAGAR HALLUCINATION) ===');

const arbitraryCases = [
  { input: 'Kamarajar Salai TC-la oil leak', expectedLoc: 'Kamarajar Salai' },
  { input: 'Station Road fuse pochu', expectedLoc: 'Station Road' },
  { input: 'Dindigul Bus Stand feeder trip', expectedLoc: 'Dindigul Bus Stand' },
];

for (const tc of arbitraryCases) {
  const parsed = parseSpokenFault(tc.input);
  const loc = parsed.ticket.location;
  const gps = parsed.ticket.gps;
  const officer = getDispatcherSection(parsed.ticket);

  const locMatch = loc === tc.expectedLoc;
  const notAnnaNagar = !gps.subdivision.includes('Anna Nagar') && officer !== 'AE/Distribution/Anna Nagar';

  console.log(`Input: "${tc.input}"`);
  console.log(`  -> Location: "${loc}" [${locMatch ? 'PASS' : 'FAIL'}]`);
  console.log(`  -> Subdivision: "${gps.subdivision}" (Never Anna Nagar: ${notAnnaNagar ? 'PASS' : 'FAIL'})`);
  console.log(`  -> Dispatcher Officer: "${officer}"`);

  if (!locMatch || !notAnnaNagar) {
    allPassed = false;
  }
}

console.log('\n=== TEST 3: REAL LIVE GPS ATTACHMENT ===');

const liveGpsOverride = {
  lat: 10.9602,
  lng: 78.0766,
  accuracy: '6m Live GPS',
  subdivision: 'Karur Section, TNPDCL',
  isLive: true,
};

const parsedLive = parseSpokenFault('Karur bypass kambi arunthuduchu', { gpsOverride: liveGpsOverride });
console.log('Live GPS Attached:', parsedLive.ticket.gps);
if (parsedLive.ticket.gps.isLive && parsedLive.ticket.gps.lat === 10.9602) {
  console.log('Real live GPS attachment: PASS');
} else {
  console.log('Real live GPS attachment: FAIL');
  allPassed = false;
}

console.log('\n=== TEST 4: UNRELATED INPUT (NO HALLUCINATED LOCATION) ===');
const unparseable = parseSpokenFault('hi');
console.log('Input: "hi" -> unparseable:', unparseable.unparseable, 'location:', unparseable.location);
if (unparseable.unparseable && unparseable.location === null) {
  console.log('No hallucinated location: PASS');
} else {
  console.log('No hallucinated location: FAIL');
  allPassed = false;
}

console.log('\n=== TEST 5: TAMIL UNICODE FAULT PARSING ===');
const tamilFault = parseSpokenFault('அண்ணா நகர் ஃபியூஸ் போச்சு');
const tamilLocOk = tamilFault.ticket?.location === 'Anna Nagar';
const tamilFaultOk = tamilFault.ticket?.fault_type === 'Blown Fuse';
console.log(`Input: "அண்ணா நகர் ஃபியூஸ் போச்சு" -> Location: "${tamilFault.ticket?.location}", Fault: "${tamilFault.ticket?.fault_type}" [${tamilLocOk && tamilFaultOk ? 'PASS' : 'FAIL'}]`);
if (!tamilLocOk || !tamilFaultOk) allPassed = false;

console.log('\n=== TEST 6: TAMIL UNICODE SAFETY GUARDRAIL ===');
const tamilSafety = parseSpokenFault('லைன் கிளியர் வேணும்');
console.log(`Input: "லைன் கிளியர் வேணும்" -> safetyBlocked: ${tamilSafety.safetyBlocked} [${tamilSafety.safetyBlocked ? 'PASS' : 'FAIL'}]`);
if (!tamilSafety.safetyBlocked) allPassed = false;

console.log('\n=== TEST 7: TAMIL UNICODE CONFIRMATION & CANCELLATION ===');
const tamilConfirm = isConfirmation('சரி');
const tamilCancel = isCancellation('வேண்டாம்');
console.log(`Confirm ("சரி"): ${tamilConfirm} [${tamilConfirm ? 'PASS' : 'FAIL'}], Cancel ("வேண்டாம்"): ${tamilCancel} [${tamilCancel ? 'PASS' : 'FAIL'}]`);
if (!tamilConfirm || !tamilCancel) allPassed = false;

console.log('\n=== TEST 8: MULTI-FIELD TARGETED CORRECTION SUMMARY ===');
const baseDraft = parseSpokenFault('Anna Nagar third street feeder-la R-phase fuse pochu').ticket;
const correctionResult = applyTargetedCorrection(baseDraft, 'TC-la oil leak');
const summaryOk =
  correctionResult.changeSummary.includes('equipment to Distribution Transformer') &&
  correctionResult.changeSummary.includes('fault type to Oil Leakage') &&
  !correctionResult.changeSummary.includes('fault_type');
console.log(`Correction ("TC-la oil leak") -> changeSummary: "${correctionResult.changeSummary}" [${summaryOk ? 'PASS' : 'FAIL'}]`);
if (!summaryOk) allPassed = false;

console.log('\n=== TEST 9: VOLTAGE RATING REGRESSION (11kV feeder trip) ===');
const annaDraft = parseSpokenFault('Anna Nagar third street R-phase fuse pochu').ticket;
const kvCorrection = applyTargetedCorrection(annaDraft, '11kV feeder trip');
const kvLocPreserved = kvCorrection.updatedTicket.location === 'Anna Nagar 3rd Street';
const kvSummaryOk =
  kvCorrection.changeSummary === 'equipment to 11kV Feeder and fault type to Feeder Tripped';
console.log(`Correction ("11kV feeder trip") -> Location: "${kvCorrection.updatedTicket.location}", Summary: "${kvCorrection.changeSummary}" [${kvLocPreserved && kvSummaryOk ? 'PASS' : 'FAIL'}]`);
if (!kvLocPreserved || !kvSummaryOk) allPassed = false;

if (allPassed) {
  console.log('\n🎉 ALL STATEWIDE GPS, TAMIL UNICODE & CORRECTION TESTS PASSED DETERMINISTICALLY!');
} else {
  console.error('\n❌ SOME TESTS FAILED');
  process.exit(1);
}
