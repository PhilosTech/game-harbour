-- AlterTable
ALTER TABLE "GameSceneTask" ADD COLUMN     "key" TEXT;

-- AlterTable
ALTER TABLE "GameSceneCheck" ADD COLUMN     "labelEn" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "labelRu" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "taskKey" TEXT;
