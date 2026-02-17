-- Add new pin hashing columns
ALTER TABLE "User" ADD COLUMN "pinHash" TEXT;
ALTER TABLE "User" ADD COLUMN "pinSalt" TEXT;

-- Note: Data migration will be handled by a separate Node.js script (migrate-pins.ts)
-- The pinHash and pinSalt will be populated by running the script after this migration
-- For now, we'll make them nullable so the migration can complete
