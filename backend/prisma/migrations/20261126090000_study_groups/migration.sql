ALTER TABLE "Document" ADD COLUMN "visibility" VARCHAR(10) NOT NULL DEFAULT 'PUBLIC' CHECK ("visibility" IN ('PUBLIC','PRIVATE'));
CREATE TABLE "StudyGroup" (
 "id" SERIAL PRIMARY KEY, "name" VARCHAR(120) NOT NULL, "description" VARCHAR(2000) NOT NULL DEFAULT '',
 "owner_id" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL
);
CREATE INDEX "StudyGroup_owner_id_idx" ON "StudyGroup"("owner_id");
CREATE TABLE "GroupMember" (
 "group_id" INTEGER NOT NULL REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "user_id" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "role" VARCHAR(10) NOT NULL DEFAULT 'MEMBER' CHECK ("role" IN ('OWNER','MANAGER','MEMBER')),
 "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY ("group_id","user_id")
);
CREATE INDEX "GroupMember_user_id_idx" ON "GroupMember"("user_id");
CREATE TABLE "GroupInvitation" (
 "id" SERIAL PRIMARY KEY, "group_id" INTEGER NOT NULL REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "user_id" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "invited_by" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "status" VARCHAR(12) NOT NULL DEFAULT 'PENDING' CHECK ("status" IN ('PENDING','ACCEPTED','DECLINED','CANCELLED')),
 "expires_at" TIMESTAMP(3) NOT NULL, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "GroupInvitation_group_id_user_id_key" ON "GroupInvitation"("group_id","user_id");
CREATE INDEX "GroupInvitation_user_id_status_idx" ON "GroupInvitation"("user_id","status");
CREATE TABLE "GroupDocument" (
 "group_id" INTEGER NOT NULL REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "document_id" INTEGER NOT NULL REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "owner_grant" BOOLEAN NOT NULL DEFAULT false,
 "shared_by" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY ("group_id","document_id")
);
CREATE INDEX "GroupDocument_document_id_idx" ON "GroupDocument"("document_id");
CREATE INDEX "GroupDocument_shared_by_idx" ON "GroupDocument"("shared_by");
CREATE TABLE "GroupCollection" (
 "id" SERIAL PRIMARY KEY, "group_id" INTEGER NOT NULL REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "created_by" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "name" VARCHAR(120) NOT NULL, "description" VARCHAR(2000) NOT NULL DEFAULT '',
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "GroupCollection_id_group_id_key" ON "GroupCollection"("id","group_id");
CREATE INDEX "GroupCollection_group_id_idx" ON "GroupCollection"("group_id");
CREATE INDEX "GroupCollection_created_by_idx" ON "GroupCollection"("created_by");
CREATE TABLE "GroupCollectionItem" (
 "collection_id" INTEGER NOT NULL, "group_id" INTEGER NOT NULL, "document_id" INTEGER NOT NULL,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY ("collection_id","document_id"),
 FOREIGN KEY ("collection_id","group_id") REFERENCES "GroupCollection"("id","group_id") ON DELETE CASCADE ON UPDATE CASCADE,
 FOREIGN KEY ("group_id","document_id") REFERENCES "GroupDocument"("group_id","document_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "GroupCollectionItem_group_id_document_id_idx" ON "GroupCollectionItem"("group_id","document_id");
CREATE TABLE "GroupPost" (
 "id" SERIAL PRIMARY KEY, "group_id" INTEGER NOT NULL REFERENCES "StudyGroup"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "user_id" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
 "content" VARCHAR(4000) NOT NULL, "request_id" VARCHAR(80) NOT NULL,
 "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "GroupPost_group_id_user_id_request_id_key" ON "GroupPost"("group_id","user_id","request_id");
CREATE INDEX "GroupPost_group_id_id_idx" ON "GroupPost"("group_id","id");
CREATE INDEX "GroupPost_user_id_idx" ON "GroupPost"("user_id");
