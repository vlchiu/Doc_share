CREATE TABLE "DirectThread" (
  "id" TEXT NOT NULL,
  "low_id" INTEGER NOT NULL,
  "high_id" INTEGER NOT NULL,
  "low_read_id" INTEGER NOT NULL DEFAULT 0,
  "high_read_id" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DirectThread_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DirectThread_order_check" CHECK ("low_id" < "high_id"),
  CONSTRAINT "DirectThread_low_id_fkey" FOREIGN KEY ("low_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DirectThread_high_id_fkey" FOREIGN KEY ("high_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "DirectThread_low_id_high_id_key" ON "DirectThread"("low_id", "high_id");
CREATE INDEX "DirectThread_low_id_updated_at_idx" ON "DirectThread"("low_id", "updated_at");
CREATE INDEX "DirectThread_high_id_updated_at_idx" ON "DirectThread"("high_id", "updated_at");
CREATE TABLE "DirectMessage" (
  "id" SERIAL NOT NULL,
  "thread_id" TEXT NOT NULL,
  "sender_id" INTEGER NOT NULL,
  "request_id" VARCHAR(36) NOT NULL,
  "content" VARCHAR(4000) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DirectMessage_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DirectMessage_thread_id_fkey" FOREIGN KEY ("thread_id") REFERENCES "DirectThread"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "DirectMessage_sender_id_fkey" FOREIGN KEY ("sender_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "DirectMessage_thread_id_sender_id_request_id_key" ON "DirectMessage"("thread_id", "sender_id", "request_id");
CREATE INDEX "DirectMessage_thread_id_id_idx" ON "DirectMessage"("thread_id", "id");
