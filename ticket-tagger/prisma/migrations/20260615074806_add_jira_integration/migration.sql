-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditAction" ADD VALUE 'JIRA_ISSUE_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'JIRA_ISSUE_FAILED';

-- AlterTable
ALTER TABLE "AiClassification" ALTER COLUMN "createdAt" SET DEFAULT EXTRACT(EPOCH FROM NOW())::INT;

-- AlterTable
ALTER TABLE "AuditLog" ALTER COLUMN "createdAt" SET DEFAULT EXTRACT(EPOCH FROM NOW())::INT;

-- AlterTable
ALTER TABLE "Ticket" ADD COLUMN     "jiraCreatedAt" INTEGER,
ADD COLUMN     "jiraIssueKey" TEXT,
ADD COLUMN     "jiraIssueUrl" TEXT,
ALTER COLUMN "createdAt" SET DEFAULT EXTRACT(EPOCH FROM NOW())::INT;
