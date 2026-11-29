import { 
  parseSpokenFault, 
  getDispatcherSection,
  isConfirmation,
  isCancellation,
  applyTargetedCorrection,
  extractLocation,
  normalizeMishearings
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

console.log('\n=== TEST 10: CHENNAI NEIGHBORHOOD CLARIFICATION (Royapettah) ===');
const royapettahResult = parseSpokenFault('Royapettah');
const royaLocOk = royapettahResult.ticket?.location === 'Royapettah';
const royaMissingFaultOk = royapettahResult.isMissingFault === true && royapettahResult.unparseable === false;
console.log(`Input: "Royapettah" -> Location: "${royapettahResult.ticket?.location}", isMissingFault: ${royapettahResult.isMissingFault} [${royaLocOk && royaMissingFaultOk ? 'PASS' : 'FAIL'}]`);
if (!royaLocOk || !royaMissingFaultOk) allPassed = false;

console.log('\n=== TEST 11: PHONETIC FEEDER REPAIR & CLARIFICATION GUARD (Madurai Peter problem) ===');
const normalizedPeter = normalizeMishearings('Peter problem');
const strictUnknownLoc = extractLocation('Piter problem', { strictKnownOnly: true });
const maduraiPeter = parseSpokenFault('Madurai Peter problem');
const peterNormOk = normalizedPeter === 'feeder problem';
const strictGuardOk = strictUnknownLoc === null;
const maduraiLocOk = maduraiPeter.ticket?.location === 'Madurai';
const maduraiEquipOk = maduraiPeter.ticket?.equipment === '11kV Feeder';
const maduraiFaultOk = maduraiPeter.ticket?.fault_type === 'Feeder Fault';
console.log(`normalizeMishearings("Peter problem") -> "${normalizedPeter}" [${peterNormOk ? 'PASS' : 'FAIL'}]`);
console.log(`extractLocation("Piter problem", { strictKnownOnly: true }) -> ${strictUnknownLoc} [${strictGuardOk ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("Madurai Peter problem") -> Loc: "${maduraiPeter.ticket?.location}", Equip: "${maduraiPeter.ticket?.equipment}", Fault: "${maduraiPeter.ticket?.fault_type}" [${maduraiLocOk && maduraiEquipOk && maduraiFaultOk ? 'PASS' : 'FAIL'}]`);
if (!peterNormOk || !strictGuardOk || !maduraiLocOk || !maduraiEquipOk || !maduraiFaultOk) allPassed = false;

console.log('\n=== TEST 12: TA-IN UNPARSEABLE & CLARIFICATION REGRESSION ===');
const unparseableTa = parseSpokenFault('கேக்குதா');
const taUnparseableOk = unparseableTa.unparseable === true && unparseableTa.ticket === undefined;
const maduraiTa = parseSpokenFault('மதுரை');
const taMaduraiOk = maduraiTa.ticket?.location === 'Madurai' && maduraiTa.isMissingFault === true;
console.log(`parseSpokenFault("கேக்குதா") -> unparseable: ${unparseableTa.unparseable}, ticket: ${unparseableTa.ticket} [${taUnparseableOk ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("மதுரை") -> Location: "${maduraiTa.ticket?.location}", isMissingFault: ${maduraiTa.isMissingFault} [${taMaduraiOk ? 'PASS' : 'FAIL'}]`);
if (!taUnparseableOk || !taMaduraiOk) allPassed = false;

console.log('\n=== TEST 13: TA-IN CONFIRM/CANCEL VARIANTS & NOISE THRESHOLD ===');
const taConfirmVariant = isConfirmation('கன்பார்ம்');
const taCancelVariant = isCancellation('வேணாம்');
const taThresholdTicket = parseSpokenFault('மதுரை பியூஸ் பிராப்ளம்', { confidence: 0.64, noiseThreshold: 0.50 });
const taStatusOk = taThresholdTicket.ticket?.status === 'Pending';
const scenario2NeedsReview = parseSpokenFault('Anna Nagar fuse pochu', { confidence: 0.58, noiseThreshold: 0.70 });
const scenario2StatusOk = scenario2NeedsReview.ticket?.status === 'Needs Review';
console.log(`isConfirmation("கன்பார்ம்"): ${taConfirmVariant} [${taConfirmVariant ? 'PASS' : 'FAIL'}], isCancellation("வேணாம்"): ${taCancelVariant} [${taCancelVariant ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("மதுரை பியூஸ் பிராப்ளம்", { confidence: 0.64, noiseThreshold: 0.50 }) -> status: "${taThresholdTicket.ticket?.status}" [${taStatusOk ? 'PASS' : 'FAIL'}]`);
console.log(`Scenario 2 (0.58 < 0.70) -> status: "${scenario2NeedsReview.ticket?.status}" [${scenario2StatusOk ? 'PASS' : 'FAIL'}]`);
if (!taConfirmVariant || !taCancelVariant || !taStatusOk || !scenario2StatusOk) allPassed = false;

console.log('\n=== TEST 14: CORRECTION NEGATION FILLER GUARD (Illa B-phase on Madurai draft) ===');
const maduraiBase = parseSpokenFault('மதுரை பியூஸ் பிராப்ளம்').ticket;
const bPhaseCorrection = applyTargetedCorrection(maduraiBase, 'Illa B-phase');
const bPhaseOk = bPhaseCorrection.updatedTicket.phase === 'B-Phase';
const maduraiKeptOk = bPhaseCorrection.updatedTicket.location === 'Madurai';
console.log(`applyTargetedCorrection(Madurai, "Illa B-phase") -> Location: "${bPhaseCorrection.updatedTicket.location}", Phase: "${bPhaseCorrection.updatedTicket.phase}" [${bPhaseOk && maduraiKeptOk ? 'PASS' : 'FAIL'}]`);
if (!bPhaseOk || !maduraiKeptOk) allPassed = false;

console.log('\n=== TEST 15: TAMIL LOCATIVE SUFFIXES & KAMBI ASR MISHEARING ===');
const velloreLoc = extractLocation('Vellore ல');
const maduraiLoc = extractLocation('Madurai யில');
const velloreFault = parseSpokenFault('வேலூர்ல கம்பியா வந்துடுச்சு');
const maduraiFault = parseSpokenFault('மதுரையில பியூஸ் போயிடுச்சு');
const velloreLocStripOk = velloreLoc === 'Vellore' && maduraiLoc === 'Madurai';
const velloreLocFaultOk =
  velloreFault.ticket?.location === 'Vellore' &&
  velloreFault.ticket?.fault_type === 'Snapped Overhead Line';
const maduraiLocFaultOk =
  maduraiFault.ticket?.location === 'Madurai' &&
  maduraiFault.ticket?.fault_type === 'Blown Fuse';
console.log(`extractLocation("Vellore ல") -> "${velloreLoc}", extractLocation("Madurai யில") -> "${maduraiLoc}" [${velloreLocStripOk ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("வேலூர்ல கம்பியா வந்துடுச்சு") -> Loc: "${velloreFault.ticket?.location}", Fault: "${velloreFault.ticket?.fault_type}" [${velloreLocFaultOk ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("மதுரையில பியூஸ் போயிடுச்சு") -> Loc: "${maduraiFault.ticket?.location}", Fault: "${maduraiFault.ticket?.fault_type}" [${maduraiLocFaultOk ? 'PASS' : 'FAIL'}]`);
if (!velloreLocStripOk || !velloreLocFaultOk || !maduraiLocFaultOk) allPassed = false;

console.log('\n=== TEST 16: BIDIRECTIONAL CLARIFICATION (MISSING LOCATION) & KAMBI ASR VARIANTS ===');
const lineMissingLoc = parseSpokenFault('லைன் ப்ராப்ளம்');
const lineMissingOk = lineMissingLoc.isMissingLocation === true && lineMissingLoc.ticket === undefined;
const kambiAzhuthuMissingLoc = parseSpokenFault('கம்பி அழுதுடுச்சு');
const kambiAzhuthuOk =
  kambiAzhuthuMissingLoc.isMissingLocation === true &&
  kambiAzhuthuMissingLoc.pendingFault === 'Snapped Overhead Line';
const kambiCutMissingLoc = parseSpokenFault('கம்பி கட் ஆயிடுச்சு');
const kambiCutOk =
  kambiCutMissingLoc.isMissingLocation === true &&
  kambiCutMissingLoc.pendingFault === 'Snapped Overhead Line';
const mergedLoc = extractLocation('வேலூர்');
const mergedWire = parseSpokenFault(`${mergedLoc} -la ${kambiAzhuthuMissingLoc.rawFaultText}`);
const mergedOk =
  mergedWire.ticket?.location === 'Vellore' &&
  mergedWire.ticket?.equipment === 'LT Distribution Line' &&
  mergedWire.ticket?.fault_type === 'Snapped Overhead Line';
console.log(`parseSpokenFault("லைன் ப்ராப்ளம்") -> isMissingLocation: ${lineMissingLoc.isMissingLocation}, ticket: ${lineMissingLoc.ticket} [${lineMissingOk ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("கம்பி அழுதுடுச்சு") -> isMissingLocation: ${kambiAzhuthuMissingLoc.isMissingLocation}, pendingFault: "${kambiAzhuthuMissingLoc.pendingFault}" [${kambiAzhuthuOk ? 'PASS' : 'FAIL'}]`);
console.log(`parseSpokenFault("கம்பி கட் ஆயிடுச்சு") -> isMissingLocation: ${kambiCutMissingLoc.isMissingLocation}, pendingFault: "${kambiCutMissingLoc.pendingFault}" [${kambiCutOk ? 'PASS' : 'FAIL'}]`);
console.log(`Merged ("வேலூர்" + "கம்பி அழுதுடுச்சு") -> Loc: "${mergedWire.ticket?.location}", Equip: "${mergedWire.ticket?.equipment}", Fault: "${mergedWire.ticket?.fault_type}" [${mergedOk ? 'PASS' : 'FAIL'}]`);
if (!lineMissingOk || !kambiAzhuthuOk || !kambiCutOk || !mergedOk) allPassed = false;

console.log('\n=== TEST 17: PARSER POLISH (இறந்த WIRE, REPEATED CITY, SCENARIO 2 NOISE PREFIX) ===');
const kambiIrantha = parseSpokenFault('கம்பி இறந்துவிட்டது');
const kambiIranthaOk =
  kambiIrantha.isMissingLocation === true &&
  kambiIrantha.pendingFault === 'Snapped Overhead Line' &&
  kambiIrantha.pendingEquipment === 'LT Distribution Line';
const dedupCity = extractLocation('Madurai Madurai');
const dedupCityOk = dedupCity === 'Madurai';
const scenario2Loc = extractLocation('Satham adhigam... Anna Nagar road-la fuse pochu kambi issue...');
const scenario2LocOk = scenario2Loc === 'Anna Nagar Road';
console.log(`parseSpokenFault("கம்பி இறந்துவிட்டது") -> isMissingLocation: ${kambiIrantha.isMissingLocation}, pendingFault: "${kambiIrantha.pendingFault}" [${kambiIranthaOk ? 'PASS' : 'FAIL'}]`);
console.log(`extractLocation("Madurai Madurai") -> "${dedupCity}" [${dedupCityOk ? 'PASS' : 'FAIL'}]`);
console.log(`extractLocation(Scenario 2) -> "${scenario2Loc}" [${scenario2LocOk ? 'PASS' : 'FAIL'}]`);
if (!kambiIranthaOk || !dedupCityOk || !scenario2LocOk) allPassed = false;

console.log('\n=== TEST 18: VELLORE KAMBI IRANTHAVITTATHU & CLIPPED PHASE CORRECTION ("be") ===');
const velloreIrantha = parseSpokenFault('வேலூர்ல கம்பி இறந்துவிட்டது');
const velloreIranthaOk =
  velloreIrantha.ticket?.location === 'Vellore' &&
  velloreIrantha.ticket?.equipment === 'LT Distribution Line' &&
  velloreIrantha.ticket?.fault_type === 'Snapped Overhead Line';
const scenario2Full = extractLocation('Satham Adhigam... Anna Nagar Road-la fuse pochu');
const scenario2FullOk = scenario2Full === 'Anna Nagar Road';
const beDraft = parseSpokenFault('Madurai Simmakkal TC-la oil leak').ticket;
const beCorrected = applyTargetedCorrection(beDraft, 'be');
const rpscCorrected = applyTargetedCorrection(beDraft, 'rpsc');
const whyCorrected = applyTargetedCorrection(beDraft, 'why');
const bePhaseOk =
  beCorrected.updatedTicket.phase === 'B-Phase' &&
  beCorrected.updatedTicket.location === 'Madurai Simmakkal' &&
  rpscCorrected.updatedTicket.phase === 'R-Phase' &&
  whyCorrected.updatedTicket.phase === 'Y-Phase';
console.log(`parseSpokenFault("வேலூர்ல கம்பி இறந்துவிட்டது") -> Loc: "${velloreIrantha.ticket?.location}", Equip: "${velloreIrantha.ticket?.equipment}", Fault: "${velloreIrantha.ticket?.fault_type}" [${velloreIranthaOk ? 'PASS' : 'FAIL'}]`);
console.log(`extractLocation("Satham Adhigam... Anna Nagar Road-la fuse pochu") -> "${scenario2Full}" [${scenario2FullOk ? 'PASS' : 'FAIL'}]`);
console.log(`applyTargetedCorrection("be"/"rpsc"/"why") -> ${beCorrected.updatedTicket.phase}/${rpscCorrected.updatedTicket.phase}/${whyCorrected.updatedTicket.phase} [${bePhaseOk ? 'PASS' : 'FAIL'}]`);
if (!velloreIranthaOk || !scenario2FullOk || !bePhaseOk) allPassed = false;

if (allPassed) {
  console.log('\n🎉 ALL STATEWIDE GPS, TAMIL UNICODE & CORRECTION TESTS PASSED DETERMINISTICALLY!');
} else {
  console.error('\n❌ SOME TESTS FAILED');
  process.exit(1);
}
