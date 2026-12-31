-- CreateEnum
CREATE TYPE "RelationKind" AS ENUM ('CONFLICT', 'BOND');

-- AlterTable
ALTER TABLE "GameHeroSlot" ADD COLUMN     "tags" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "GameScene" ADD COLUMN     "hiddenTable" JSONB,
ADD COLUMN     "isHazardous" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "GameSceneCheck" ADD COLUMN     "favoredSlotId" TEXT,
ADD COLUMN     "requiredTag" TEXT;

-- AlterTable
ALTER TABLE "GameTemplate" ADD COLUMN     "diceConfig" JSONB;

-- CreateTable
CREATE TABLE "GameSkillTag" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "key" TEXT NOT NULL,
    "labelRu" TEXT NOT NULL,
    "labelEn" TEXT NOT NULL,

    CONSTRAINT "GameSkillTag_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GameHeroRelation" (
    "id" TEXT NOT NULL,
    "gameId" TEXT NOT NULL,
    "slotAId" TEXT NOT NULL,
    "slotBId" TEXT NOT NULL,
    "kind" "RelationKind" NOT NULL,
    "noteRu" TEXT NOT NULL,
    "noteEn" TEXT NOT NULL,

    CONSTRAINT "GameHeroRelation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GameSkillTag_gameId_order_idx" ON "GameSkillTag"("gameId", "order");

-- CreateIndex
CREATE UNIQUE INDEX "GameSkillTag_gameId_key_key" ON "GameSkillTag"("gameId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "GameHeroRelation_gameId_slotAId_slotBId_key" ON "GameHeroRelation"("gameId", "slotAId", "slotBId");

-- AddForeignKey
ALTER TABLE "GameSkillTag" ADD CONSTRAINT "GameSkillTag_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "GameTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameHeroRelation" ADD CONSTRAINT "GameHeroRelation_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "GameTemplate"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameHeroRelation" ADD CONSTRAINT "GameHeroRelation_slotAId_fkey" FOREIGN KEY ("slotAId") REFERENCES "GameHeroSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameHeroRelation" ADD CONSTRAINT "GameHeroRelation_slotBId_fkey" FOREIGN KEY ("slotBId") REFERENCES "GameHeroSlot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GameSceneCheck" ADD CONSTRAINT "GameSceneCheck_favoredSlotId_fkey" FOREIGN KEY ("favoredSlotId") REFERENCES "GameHeroSlot"("id") ON DELETE SET NULL ON UPDATE CASCADE;

