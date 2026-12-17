/*
  Warnings:

  - The primary key for the `ArticleMedia` table will be changed. If it partially fails, the table could be left without primary key constraint.

*/
-- AlterTable
ALTER TABLE "ArticleMedia" DROP CONSTRAINT "ArticleMedia_pkey",
ADD CONSTRAINT "ArticleMedia_pkey" PRIMARY KEY ("articleId", "mediaId");
