import { describe, expect, it } from "vitest";
import { parseAnswer, repairJson } from "..";
import { skeletonAnswer } from "./fixtures";

const json = () => JSON.stringify(skeletonAnswer(), null, 2);

describe("repairJson", () => {
  it("strips fences and chat text without calling it a repair", () => {
    const result = repairJson('Here you go:\n```json\n{"a": 1}\n```\nEnjoy {it}');
    expect(result).toMatchObject({ ok: true, value: { a: 1 }, repaired: false, truncated: false });
  });

  it("fixes trailing commas, comments and smart quotes", () => {
    const result = repairJson('{ “a”: [1, 2,], // note\n "b": "it\'s", }');
    expect(result).toMatchObject({ ok: true, value: { a: [1, 2], b: "it's" }, repaired: true, truncated: false });
  });

  it("keeps typographic quotes inside a string", () => {
    const result = repairJson('{"a": "say “go” }"}');
    expect(result).toMatchObject({ ok: true, value: { a: "say “go” }" }, repaired: false });
  });

  it("detects a truncated answer", () => {
    const result = repairJson('```json\n{"scenes": [{"sceneKey": "scene_01"}, {"sceneKey": "sce');
    expect(result).toMatchObject({ ok: true, truncated: true, cutInsideItem: true });
  });

  it("reports the line and fragment of a broken answer", () => {
    const result = repairJson('Text\n{\n"a": 1}\n"b": 2}');
    expect(result).toMatchObject({ ok: false, line: 3 });
    expect(repairJson("no json here")).toMatchObject({ ok: false, line: 1, fragment: "no json here" });
  });
});

describe("parseAnswer", () => {
  it("parses a skeleton", () => {
    const result = parseAnswer(json());
    expect(result).toMatchObject({ status: "ok", pass: "skeleton", repaired: false, problems: [] });
  });

  it("reports an answer without version as v1", () => {
    expect(parseAnswer('{"scenes": []}').status).toBe("v1");
  });

  it("rejects another version", () => {
    expect(parseAnswer('{"version": 4}').problems[0].code).toBe("version_unsupported");
  });

  it("addresses schema errors by keys", () => {
    const answer = skeletonAnswer();
    answer.scenes[1].outcomes[1].effects[0].op = "multiply";
    const result = parseAnswer(JSON.stringify(answer));
    expect(result.status).toBe("failed");
    expect(result.problems[0]).toMatchObject({ code: "schema_invalid", path: "scene_02.outcomes.failure.effects.0.op" });
  });

  it("drops the half-written scene and names the last complete one", () => {
    const text = json();
    const cut = text.slice(0, text.indexOf('"scene_02"') + 60);
    const result = parseAnswer(cut);
    expect(result).toMatchObject({ status: "ok", truncated: true });
    expect(result.status === "ok" && result.patch.scenes?.map((scene) => scene.sceneKey)).toEqual(["scene_01"]);
    expect(result.problems[0]).toMatchObject({ code: "answer_truncated", params: { after: "scene_01" } });
  });

  it("reports duplicate keys", () => {
    const answer = skeletonAnswer();
    answer.scenes[1].sceneKey = "scene_01";
    expect(parseAnswer(JSON.stringify(answer)).problems.map((p) => p.code)).toContain("scene_key_duplicate");
  });

  it("adds no fields to a partial fix", () => {
    const result = parseAnswer('{"version": 2, "pass": "skeleton", "scenes": [{"sceneKey": "scene_01"}]}');
    expect(result.status === "ok" && result.patch).toStrictEqual({ scenes: [{ sceneKey: "scene_01" }] });
  });

  it("parses a texts batch", () => {
    const result = parseAnswer('{"version": "2", "pass": "texts", "scenes": [{"sceneKey": " Scene_01 "}]}');
    expect(result).toMatchObject({ status: "ok", pass: "texts", patch: { scenes: [{ sceneKey: "scene_01" }] } });
  });
});
