-- AlterTable
ALTER TABLE "GameSceneIllustration" ALTER COLUMN "imageUrl" DROP NOT NULL,
ADD COLUMN     "labelRu" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "labelEn" TEXT NOT NULL DEFAULT '';
