-- CreateEnum
CREATE TYPE "VariableKind" AS ENUM ('COUNTER', 'FLAG', 'CHOICE');

-- CreateEnum
CREATE TYPE "RollMode" AS ENUM ('SKILL', 'SCALE');

-- AlterTable
ALTER TABLE "GameTemplate" ADD COLUMN     "generationSettings" JSONB,
ALTER COLUMN "traitPointsPerStat" SET DEFAULT 3,
ALTER COLUMN "defaultStrengthValue" SET DEFAULT 5,
ALTER COLUMN "defaultWeaknessValue" SET DEFAULT 3;

-- AlterTable
ALTER TABLE "GameHeroSlot" ADD COLUMN     "key" TEXT,
ALTER COLUMN "strengthValue" SET DEFAULT 5,
ALTER COLUMN "weaknessValue" SET DEFAULT 3;

-- AlterTable
ALTER TABLE "GameTrait" ADD COLUMN     "key" TEXT;

-- AlterTable
ALTER TABLE "GameSceneTask" ADD COLUMN     "heroSlotId" TEXT;

-- Backfill keys: snake_case latin from labelEn (labelRu transliterated as fallback), "_2", "_3"... on duplicates within a game
CREATE FUNCTION pg_temp.gh_slug(label_en TEXT, label_ru TEXT, fallback TEXT) RETURNS TEXT AS $$
DECLARE
  src TEXT := lower(coalesce(label_en, ''));
  result TEXT;
BEGIN
  IF src !~ '[a-z0-9]' THEN
    src := lower(coalesce(label_ru, ''));
    src := replace(src, 'щ', 'shch');
    src := replace(src, 'ж', 'zh');
    src := replace(src, 'х', 'kh');
    src := replace(src, 'ц', 'ts');
    src := replace(src, 'ч', 'ch');
    src := replace(src, 'ш', 'sh');
    src := replace(src, 'ю', 'yu');
    src := replace(src, 'я', 'ya');
    src := replace(src, 'ё', 'e');
    src := translate(src, 'абвгдезийклмнопрстуфыэъь', 'abvgdeziyklmnoprstufye');
  END IF;
  result := trim(both '_' from regexp_replace(src, '[^a-z0-9]+', '_', 'g'));
  IF result = '' THEN
    result := fallback;
  ELSIF result ~ '^[0-9]' THEN
    result := fallback || '_' || result;
  END IF;
  RETURN left(result, 48);
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  r RECORD;
  base TEXT;
  candidate TEXT;
  n INT;
BEGIN
  FOR r IN SELECT "id", "gameId", "labelEn", "labelRu" FROM "GameHeroSlot" ORDER BY "gameId", "order", "id" LOOP
    base := pg_temp.gh_slug(r."labelEn", r."labelRu", 'role');
    candidate := base;
    n := 1;
    WHILE EXISTS (SELECT 1 FROM "GameHeroSlot" WHERE "gameId" = r."gameId" AND "key" = candidate) LOOP
      n := n + 1;
      candidate := base || '_' || n;
    END LOOP;
    UPDATE "GameHeroSlot" SET "key" = candidate WHERE "id" = r."id";
  END LOOP;

  FOR r IN SELECT "id", "gameId", "labelEn", "labelRu" FROM "GameTrait" ORDER BY "gameId", "order", "id" LOOP
    base := pg_temp.gh_slug(r."labelEn", r."labelRu", 'trait');
    candidate := base;
    n := 1;
    WHILE EXISTS (SELECT 1 FROM "GameTrait" WHERE "gameId" = r."gameId" AND "key" = candidate) LOOP
      n := n + 1;
      candidate := base || '_' || n;
    END LOOP;
    UPDATE "GameTrait" SET "key" = candidate WHERE "id" = r."id";
  END LOOP;
END;
$$;

DROP FUNCTION pg_temp.gh_slug(TEXT, TEXT, TEXT);

ALTER TABLE "GameHeroSlot" ALTER COLUMN "key" SET NOT NULL;
ALTER TABLE "GameTrait" ALTER COLUMN "key" SET NOT NULL;

-- Bonus scale: "the number is the bonus" (traits 0..3, strength +5, weakness -3)
UPDATE "GameTemplate" SET "traitPointsPerStat" = 3, "defaultStrengthValue" = 5, "defaultWeaknessValue" = 3;
UPDATE "GameHeroSlot" SET "strengthValue" = 5, "weaknessValue" = 3;

UPDATE "SessionPlayer"
SET "characterJson" = jsonb_set(
  "characterJson",
  '{rolledTraits}',
  (
    SELECT coalesce(jsonb_agg(
      CASE
        WHEN jsonb_typeof(t -> 'value') = 'number' THEN
          jsonb_set(t, '{value}', to_jsonb(least(3, greatest(0, round((t ->> 'value')::numeric / 10)))::int))
        ELSE t
      END
      ORDER BY idx
    ), '[]'::jsonb)
    FROM jsonb_array_elements("characterJson" -> 'rolledTraits') WITH ORDINALITY AS e(t, idx)
  )
)
WHERE jsonb_typeof("characterJson") = 'object'
  AND jsonb_typeof("characterJson" -> 'rolledTraits') = 'array';

-- CreateTable
CREATE TABLE "GameVariable" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "labelRu" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "kind" "VariableKind" NOT NULL,
    "minValue" INTEGER,
    "maxValue" INTEGER,
    "initialValue" JSONB NOT NULL,
    "options" JSONB,
    "visibleToPlayers" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "GameVariable_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameEnding" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "titleRu" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "conditions" JSONB NOT NULL,
    "isFallback" BOOLEAN NOT NULL DEFAULT false,
    "leaningRu" TEXT,
    "leaningEn" TEXT,
    "epilogueRu" TEXT NOT NULL,
    "epilogueEn" TEXT NOT NULL,

    CONSTRAINT "GameEnding_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameSceneCheck" (
    "id" TEXT NOT NULL,
    "sceneId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'roll',
    "mode" "RollMode" NOT NULL,
    "die" INTEGER NOT NULL,
    "traitKey" TEXT,
    "dc" INTEGER,
    "heroSlotId" TEXT,

    CONSTRAINT "GameSceneCheck_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameSceneOutcome" (
    "id" TEXT NOT NULL,
    "sceneId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "labelRu" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,
    "group" TEXT NOT NULL DEFAULT 'roll',
    "match" JSONB,
    "textRu" TEXT,
    "textEn" TEXT,
    "effects" JSONB NOT NULL,

    CONSTRAINT "GameSceneOutcome_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameVariable_gameId_order_idx" ON "GameVariable"("gameId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GameVariable_gameId_key_key" ON "GameVariable"("gameId", "key");

-- CreateIndex
CREATE INDEX "GameEnding_gameId_order_idx" ON "GameEnding"("gameId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GameEnding_gameId_key_key" ON "GameEnding"("gameId", "key");

-- CreateIndex
CREATE INDEX "GameSceneCheck_sceneId_order_idx" ON "GameSceneCheck"("sceneId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GameSceneCheck_sceneId_group_key" ON "GameSceneCheck"("sceneId", "group");

-- CreateIndex
CREATE INDEX "GameSceneOutcome_sceneId_order_idx" ON "GameSceneOutcome"("sceneId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GameHeroSlot_gameId_key_key" ON "GameHeroSlot"("gameId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "GameTrait_gameId_key_key" ON "GameTrait"("gameId", "key");

-- AddForeignKey
ALTER TABLE "GameVariable" ADD CONSTRAINT "GameVariable_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "GameTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameEnding" ADD CONSTRAINT "GameEnding_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "GameTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSceneTask" ADD CONSTRAINT "GameSceneTask_heroSlotId_fkey" FOREIGN KEY ("heroSlotId") REFERENCES "GameHeroSlot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSceneCheck" ADD CONSTRAINT "GameSceneCheck_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "GameScene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSceneCheck" ADD CONSTRAINT "GameSceneCheck_heroSlotId_fkey" FOREIGN KEY ("heroSlotId") REFERENCES "GameHeroSlot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSceneOutcome" ADD CONSTRAINT "GameSceneOutcome_sceneId_fkey" FOREIGN KEY ("sceneId") REFERENCES "GameScene"("id") ON DELETE CASCADE ON UPDATE CASCADE;

