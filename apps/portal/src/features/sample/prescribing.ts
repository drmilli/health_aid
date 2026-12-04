/**
 * Demo prescribing guard rails (PRD TEL-11). Real rules come from the provider's verified licence,
 * jurisdiction and a clinically validated drug database; this only demonstrates the UI states.
 */
export const licence = { holder: "Dr. Adaeze Okonkwo", scope: "General practitioner", number: "SAMPLE-0000", controlledAllowed: false };

export function prescribingWarnings(drug: string, allergies: string[]): { block: boolean; message: string }[] {
  const name = drug.toLowerCase();
  const warnings: { block: boolean; message: string }[] = [];
  if (/controlled|opioid|morphine|codeine/.test(name) && !licence.controlledAllowed) warnings.push({ block: true, message: "Your licence scope doesn't allow prescribing controlled medicines on Health Aid." });
  allergies.forEach((allergy) => {
    const a = allergy.toLowerCase();
    if (name.includes(a) || (a.includes("penicillin") && /amoxicillin|ampicillin|penicillin/.test(name))) warnings.push({ block: false, message: `Patient reports an allergy: ${allergy}. Confirm before prescribing.` });
  });
  return warnings;
}
