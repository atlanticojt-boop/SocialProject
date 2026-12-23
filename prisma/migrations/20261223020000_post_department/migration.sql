ALTER TABLE "posts" ADD COLUMN "departmentId" INTEGER;
CREATE INDEX "posts_departmentId_idx" ON "posts"("departmentId");
ALTER TABLE "posts" ADD CONSTRAINT "posts_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "departments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
