import { SceneType } from "@prisma/client";
import { z } from "zod";
import { sceneKeySchema } from "@/lib/scene-key";

const importedSceneTaskSchema = z.object({
  textRu: z.string().trim(),
  textEn: z.string().trim(),
});

const illustrationHintSchema = z.object({
  hintRu: z.string().trim(),
  hintEn: z.string().trim(),
});

export const importedSceneSchema = z.object({
  sceneKey: sceneKeySchema,
  type: z.nativeEnum(SceneType).default(SceneType.STORY),
  contentRu: z.string().trim(),
  contentEn: z.string().trim(),
  hostOnlyNotes: z.string().trim().optional().default(""),
  imageUrl: z.string().trim().optional().default(""),
  illustrationHints: z.array(illustrationHintSchema).optional().default([]),
  tasks: z.array(importedSceneTaskSchema).optional().default([]),
  playerTaskRu: z.string().trim().optional().default(""),
  playerTaskEn: z.string().trim().optional().default(""),
});

export const importedScenesPayloadSchema = z.object({
  masterNotes: z.string().trim().optional().default(""),
  scenes: z.array(importedSceneSchema).min(1).max(50),
});

export type ImportedScene = z.infer<typeof importedSceneSchema>;

export type SceneImportError =
  | "INVALID_JSON"
  | "INVALID_FORMAT"
  | "DUPLICATE_SCENE_KEY"
  | "EMPTY_SCENES";

export type SceneImportResult =
  | { ok: true; scenes: ImportedScene[]; masterNotes: string }
  | { ok: false; code: SceneImportError; message?: string };

export function appendIllustrationHintsToNotes(
  hostOnlyNotes: string,
  hints: Array<{ hintRu: string; hintEn: string }>,
): string {
  if (hints.length === 0) {
    return hostOnlyNotes;
  }

  const lines = hints.map((hint, index) => {
    const ru = hint.hintRu.trim();
    const en = hint.hintEn.trim();
    if (ru && en) {
      return `${index + 1}. ${ru} / ${en}`;
    }
    return `${index + 1}. ${ru || en}`;
  });

  const block = `\n\n[Image search labels]\n${lines.join("\n")}`;
  return `${hostOnlyNotes}${block}`.trim();
}

function normalizeImportedScene(scene: ImportedScene): ImportedScene {
  const { illustrationHints, imageUrl, ...rest } = scene;

  return {
    ...rest,
    imageUrl: imageUrl?.startsWith("http") ? imageUrl : "",
    hostOnlyNotes: appendIllustrationHintsToNotes(
      rest.hostOnlyNotes,
      illustrationHints,
    ),
    illustrationHints: [],
  };
}

function extractJsonBlock(raw: string): string {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = raw.indexOf("{");
  const lastBrace = raw.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return raw.slice(firstBrace, lastBrace + 1);
  }

  return raw.trim();
}

export function parseImportedScenes(raw: string): SceneImportResult {
  let parsed: unknown;

  try {
    parsed = JSON.parse(extractJsonBlock(raw));
  } catch {
    return { ok: false, code: "INVALID_JSON" };
  }

  const validated = importedScenesPayloadSchema.safeParse(parsed);
  if (!validated.success) {
    return { ok: false, code: "INVALID_FORMAT" };
  }

  const keys = new Set<string>();
  const scenes: ImportedScene[] = [];
  const rawScenes = validated.data.scenes;
  const masterNotes = validated.data.masterNotes;

  for (let index = 0; index < rawScenes.length; index += 1) {
    const scene = rawScenes[index];

    if (keys.has(scene.sceneKey)) {
      return { ok: false, code: "DUPLICATE_SCENE_KEY" };
    }
    keys.add(scene.sceneKey);

    if (!scene.contentRu && !scene.contentEn) {
      return { ok: false, code: "INVALID_FORMAT" };
    }

    scenes.push(normalizeImportedScene(scene));
  }

  return { ok: true, scenes, masterNotes };
}
