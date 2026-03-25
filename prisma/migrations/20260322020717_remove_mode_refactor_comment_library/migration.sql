/*
  Warnings:

  - You are about to drop the column `mode` on the `comment_library` table. All the data in the column will be lost.
  - Made the column `category` on table `comment_library` required. This step will fail if there are existing NULL values in that column.
  - Made the column `time_point` on table `comment_library` required. This step will fail if there are existing NULL values in that column.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_comment_library" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "subject" TEXT,
    "level" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "time_point" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);
INSERT INTO "new_comment_library" ("category", "content", "created_at", "id", "level", "subject", "time_point", "updated_at") SELECT "category", "content", "created_at", "id", "level", "subject", "time_point", "updated_at" FROM "comment_library";
DROP TABLE "comment_library";
ALTER TABLE "new_comment_library" RENAME TO "comment_library";
CREATE INDEX "comment_library_category_level_time_point_idx" ON "comment_library"("category", "level", "time_point");
CREATE INDEX "comment_library_category_subject_level_time_point_idx" ON "comment_library"("category", "subject", "level", "time_point");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
