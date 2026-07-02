-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED');

-- CreateEnum
CREATE TYPE "AiCategory" AS ENUM ('BILLING', 'BUG_REPORT', 'FEATURE_REQUEST', 'REFUND_REQUEST', 'TECHNICAL_ISSUE', 'ACCOUNT_ISSUE', 'GENERAL');

-- CreateEnum
CREATE TYPE "AiPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AuditAction" AS ENUM ('CREATED', 'UPDATED', 'DELETED', 'TAGGED', 'RETAGGED');

-- CreateEnum
CREATE TYPE "ClassifiedBy" AS ENUM ('AUTO', 'MANUAL');

-- CreateTable
CREATE TABLE "Ticket" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "customerName" TEXT,
    "customerEmail" TEXT NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'OPEN',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::INT,
    "updatedAt" INTEGER,
    "deletedAt" INTEGER,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "deletedBy" TEXT,

    CONSTRAINT "Ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiClassification" (
    "id" TEXT NOT NULL,
    "ticketId" TEXT NOT NULL,
    "category" "AiCategory" NOT NULL,
    "priority" "AiPriority" NOT NULL,
    "confidenceScore" DOUBLE PRECISION NOT NULL,
    "reasoning" TEXT NOT NULL,
    "rawLlmResponse" TEXT NOT NULL,
    "isLatest" BOOLEAN NOT NULL DEFAULT true,
    "classifiedBy" "ClassifiedBy" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::INT,
    "deletedAt" INTEGER,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "deletedBy" TEXT,

    CONSTRAINT "AiClassification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" "AuditAction" NOT NULL,
    "metadata" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" INTEGER NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW())::INT,
    "updatedAt" INTEGER,
    "deletedAt" INTEGER,
    "createdBy" TEXT,
    "updatedBy" TEXT,
    "deletedBy" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AiClassification_ticketId_idx" ON "AiClassification"("ticketId");

-- CreateIndex
CREATE INDEX "AiClassification_ticketId_isLatest_idx" ON "AiClassification"("ticketId", "isLatest");

-- AddForeignKey
ALTER TABLE "AiClassification" ADD CONSTRAINT "AiClassification_ticketId_fkey" FOREIGN KEY ("ticketId") REFERENCES "Ticket"("id") ON DELETE CASCADE ON UPDATE CASCADE;
