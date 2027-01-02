import { z } from "zod";

export const MAX_SCENE_TITLE_LENGTH = 80;

export const sceneKeySchema = z
  .string()
  .trim()
  .min(1)
  .max(64)
  .regex(/^[a-z0-9_-]+$/, "INVALID_SCENE_KEY");
