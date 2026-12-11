import { describe, expect, test } from "bun:test";
import { createAdditionQuestion, isAnalyticsPage, isCorrectAnswer, needsGrownUpGate, removalMessage } from "../lib/parent-safety";

describe("parent safety rules", () => {
  test("Google Analytics is limited to exactly the four public pages", () => {
    for (const path of ["/", "/privacy", "/terms", "/contact"]) expect(isAnalyticsPage(path)).toBe(true);
    for (const path of ["/auth", "/dashboard", "/play", "/play/child", "/session/child", "/stickers/child", "/children/child", "/world", "/_authenticated/dashboard"]) expect(isAnalyticsPage(path)).toBe(false);
  });
  test("child screens require the gate before dashboard navigation", () => {
    for (const from of ["/play", "/play/child", "/session/child", "/stickers/child"]) expect(needsGrownUpGate(from, "/dashboard")).toBe(true);
    expect(needsGrownUpGate("/auth", "/dashboard")).toBe(false);
    expect(needsGrownUpGate("/play/child", "/play")).toBe(false);
  });
  test("addition operands include both endpoints 5 and 12", () => {
    expect(createAdditionQuestion(() => 0)).toEqual({ left: 5, right: 5 });
    expect(createAdditionQuestion(() => 0.999)).toEqual({ left: 12, right: 12 });
  });
  test("only a correct addition answer permits continuing", () => {
    const question = { left: 5, right: 12 };
    expect(isCorrectAnswer("17", question)).toBe(true);
    for (const answer of ["", "16", "17abc", "1.7", "0x11"]) expect(isCorrectAnswer(answer, question)).toBe(false);
  });
  test("removal confirmation names the child and warns of irreversible progress deletion", () => {
    expect(removalMessage("Ellie")).toBe("Remove Ellie? This deletes all their progress and can't be undone.");
  });
});