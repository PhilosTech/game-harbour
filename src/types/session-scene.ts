import type { SceneType } from "@prisma/client";

export type SessionSceneTaskData = {
  id: string;
  order: number;
  key: string | null;
  textRu: string;
  textEn: string;
  heroSlotId: string | null;
};

export type SessionSceneIllustrationData = {
  id: string;
  order: number;
  /** null = an empty slot: the host sees its label, players nothing. */
  imageUrl: string | null;
  labelRu: string;
  labelEn: string;
};

export type SessionSceneData = {
  id: string;
  order: number;
  sceneKey: string;
  titleRu: string;
  titleEn: string;
  type: SceneType;
  contentRu: string;
  contentEn: string;
  hostOnlyNotes: string | null;
  imageUrl: string | null;
  tasks: SessionSceneTaskData[];
  illustrations: SessionSceneIllustrationData[];
};
