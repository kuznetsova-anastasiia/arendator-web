ALTER TYPE "Pets" RENAME TO "Pets_old";

CREATE TYPE "Pets" AS ENUM ('cat', 'dog', 'other');

ALTER TABLE "tenant_profiles" ALTER COLUMN "pets" TYPE "Pets"[] USING (CASE
  WHEN "pets" = 'none' THEN ARRAY[]::"Pets"[]
  ELSE ARRAY["pets"::text::"Pets"]
END);

DROP TYPE "Pets_old";
