CREATE TYPE "MoveInPeriod" AS ENUM ('asap', 'within_month', 'in_1_3_months', 'flexible');

ALTER TABLE "listings" ADD COLUMN "move_in" "MoveInPeriod";

UPDATE "listings" SET "move_in" = (CASE
  WHEN "move_in_date" <= CURRENT_DATE + 14 THEN 'asap'
  WHEN "move_in_date" <= CURRENT_DATE + 31 THEN 'within_month'
  WHEN "move_in_date" <= CURRENT_DATE + 92 THEN 'in_1_3_months'
  ELSE 'flexible'
END)::"MoveInPeriod";

ALTER TABLE "listings" ALTER COLUMN "move_in" SET NOT NULL;

ALTER TABLE "listings" DROP COLUMN "move_in_date";
