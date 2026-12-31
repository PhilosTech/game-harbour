import { GENERATION_FORMAT_VERSION } from "../types";
import type { PromptContext } from "./context";
import { EPILOGUE_LENGTH, SCENE_TEXT_LENGTH } from "./limits";
import { localised } from "./skeleton-sample";

export function buildTextsSample(context: PromptContext, hasScenes: boolean, hasEndings: boolean): object {
  const { t } = context;
  const text = (base: string, placeholder: string) => localised(context, base, placeholder);
  const scene = {
    sceneKey: t("<ключ сцены из запроса>", "<requested scene key>"),
    ...text("content", t(`<текст сцены, ${SCENE_TEXT_LENGTH} символов>`, `<scene text, ${SCENE_TEXT_LENGTH} characters>`)),
    hostOnlyNotes: t("<три слоя заметок>", "<three layers of notes>"),
    tasks: [
      {
        key: t("<ключ задания из каркаса>", "<task key from the skeleton>"),
        ...text("text", t("<задание>", "<task>")),
      },
    ],
    outcomes: [
      {
        key: t("<ключ исхода из каркаса>", "<outcome key from the skeleton>"),
        ...text("text", t("<текст перехода>", "<transition text>")),
      },
    ],
  };
  const ending = {
    key: t("<ключ концовки из запроса>", "<requested ending key>"),
    ...text("leaning", t("<к чему склоняется история>", "<where the story is heading>")),
    ...text("epilogue", t(`<эпилог, ${EPILOGUE_LENGTH} символов>`, `<epilogue, ${EPILOGUE_LENGTH} characters>`)),
  };
  return {
    version: GENERATION_FORMAT_VERSION,
    pass: "texts",
    ...(hasScenes ? { scenes: [scene] } : {}),
    ...(hasEndings ? { endings: [ending] } : {}),
  };
}
