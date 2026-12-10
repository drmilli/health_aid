import { aiApi, isApiError } from "@health-aid/types";
import { specialtyFromApi } from "@/features/catalog/specialties";
import { apiClient } from "@/lib/api";
import { reply, type AssistantReply } from "./engine";

export const ai = aiApi(apiClient);

/** The patient hasn't opted in to the current AI consent version. */
export class AiConsentNeededError extends Error {}

/**
 * Specialty guidance from the NVIDIA-backed API. Emergencies and medicine questions are answered
 * here first and never sent: the browser check is a second safety net alongside the server's own.
 */
export async function liveReply(input: string): Promise<AssistantReply> {
  const local = reply(input);
  if (local.kind === "emergency" || local.kind === "decline") return local;

  let result;
  try {
    result = await ai.guidance(input, false);
  } catch (error) {
    if (isApiError(error) && error.code === "FORBIDDEN") throw new AiConsentNeededError();
    throw error;
  }
  if ("route" in result) return { kind: "emergency", text: result.instructions };

  const options = result.specialties.map((item) => ({ item, known: specialtyFromApi(item.name) }));
  if (!options.length) {
    return {
      kind: "info",
      text: "I couldn't match that to one type of care. A general doctor can check you and refer you if needed. This is a suggestion, not a diagnosis.",
      links: [{ href: "/search?specialty=primary-care", label: "Find a general doctor" }],
    };
  }
  const first = options[0]!.known;
  return {
    kind: "specialty",
    text: `Seeing ${first?.doctor ?? "a specialist"} may be a good place to start. A general doctor can also check you and refer you if needed. This is a suggestion, not a diagnosis.`,
    suggestions: options.map(({ item, known }) => ({ slug: known?.slug ?? item.name, label: known?.name ?? item.name })),
  };
}
