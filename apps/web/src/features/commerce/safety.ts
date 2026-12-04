/**
 * Flags profile allergies whose words appear in a product name. This is only a prompt to talk to
 * the pharmacist: it is not a clinical interaction or allergy check. The real check is done by
 * the pharmacist (PRD PHA-6) and, later, a clinically validated service.
 */
export function allergyMatches(productName: string, allergies: string[]): string[] {
  const name = productName.toLowerCase();
  return allergies.filter((allergy) => {
    const term = allergy.trim().toLowerCase();
    if (term.length < 3) return false;
    return name.includes(term) || (term.includes("penicillin") && /amoxicillin|ampicillin|penicillin/.test(name));
  });
}
