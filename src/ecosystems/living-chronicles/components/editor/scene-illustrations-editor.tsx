"use client";

import { ImageUploadField } from "@/components/bridge/image-upload-field";
import { newClientId, type IllustrationRow } from "@/ecosystems/living-chronicles/lib/editor-rows";
import { useTranslations } from "next-intl";
import { smallButtonClass } from "./editor-styles";

type SceneIllustrationsEditorProps = {
  gameId: string;
  sceneId: string;
  illustrations: IllustrationRow[];
  onChange: (illustrations: IllustrationRow[]) => void;
};

export function SceneIllustrationsEditor({ gameId, sceneId, illustrations, onChange }: SceneIllustrationsEditorProps) {
  const t = useTranslations("bridge");

  return (
    <section className="space-y-3 rounded-xl border border-border p-4">
      <div className="space-y-1">
        <p className="text-sm font-medium">{t("sceneIllustrations")}</p>
        <p className="text-xs text-muted">{t("sceneIllustrationsHint")}</p>
      </div>
      {illustrations.length === 0 ? <p className="text-xs text-muted">{t("sceneIllustrationsEmpty")}</p> : null}
      <ul className="space-y-3">
        {illustrations.map((illustration, index) => (
          <li key={illustration.clientId} className="rounded-xl border border-border p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted">{t("sceneIllustrationNumber", { number: index + 1 })}</span>
              <button
                type="button"
                onClick={() => onChange(illustrations.filter((item) => item.clientId !== illustration.clientId))}
                className="min-h-11 px-2 text-xs text-red-300 hover:text-red-200"
              >
                {t("removeSceneIllustration")}
              </button>
            </div>
            <ImageUploadField
              gameId={gameId}
              sceneId={sceneId}
              kind="illustration"
              assetId={illustration.clientId}
              title={t("sceneIllustrationNumber", { number: index + 1 })}
              value={illustration.imageUrl}
              onChange={(imageUrl) =>
                onChange(
                  illustrations.map((item) => (item.clientId === illustration.clientId ? { ...item, imageUrl } : item)),
                )
              }
              compact
            />
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange([...illustrations, { clientId: newClientId(), imageUrl: "" }])}
        disabled={illustrations.length >= 20}
        className={smallButtonClass}
      >
        {t("addSceneIllustration")}
      </button>
    </section>
  );
}
