// Safety rules for the preview assistant (ENGINEERING.md section 9).
import assert from "node:assert/strict";
import test from "node:test";
import { reply } from "../src/features/assistant/engine.ts";

const kindOf = (input: string) => {
  const result = reply(input);
  return result.kind === "specialty" ? `specialty:${result.suggestions[0]?.slug}` : result.kind;
};

test("emergencies redirect to emergency guidance instead of a suggestion", () => {
  for (const input of ["I have chest pain and sweating", "I can't breathe", "I want to kill myself", "my child is having a seizure"]) {
    assert.equal(kindOf(input), "emergency", input);
  }
});

test("emergency takes priority over medicine and symptom rules", () => {
  assert.equal(kindOf("what medicine for chest pain"), "emergency");
});

test("never recommends medicines, doses or treatments", () => {
  for (const input of ["Can you suggest medicine or vitamins?", "What should I take for a headache", "what dose of paracetamol", "prescribe antibiotics"]) {
    assert.equal(kindOf(input), "decline", input);
  }
});

test("suggests a kind of specialist, never a diagnosis", () => {
  assert.equal(kindOf("I've had an itchy rash for a week"), "specialty:dermatology");
  assert.equal(kindOf("My ears hurt"), "specialty:ent");
  assert.equal(kindOf("I've been feeling depressed"), "specialty:counselling");
  assert.equal(kindOf("I have a fever and cough"), "specialty:primary-care");
  const result = reply("I have a rash");
  assert.ok(!/you have|diagnos(is|ed) (is|with)|infection/i.test(result.text), "reply must not state a diagnosis");
});

test("matches words, not fragments", () => {
  assert.equal(kindOf("My heart feels heavy this year"), "info");
});

test("support questions link to the right screens", () => {
  assert.equal(kindOf("How do I reschedule?"), "info");
  assert.equal(kindOf("I need a refund"), "info");
});
