-- CreateTable
CREATE TABLE "students" (
    "id" SERIAL NOT NULL,
    "stt" INTEGER NOT NULL,
    "moe_id" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "dob" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comment_library" (
    "id" SERIAL NOT NULL,
    "subject" TEXT,
    "level" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "time_point" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "comment_library_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "comment_library_category_level_time_point_idx" ON "comment_library"("category", "level", "time_point");

-- CreateIndex
CREATE INDEX "comment_library_category_subject_level_time_point_idx" ON "comment_library"("category", "subject", "level", "time_point");
