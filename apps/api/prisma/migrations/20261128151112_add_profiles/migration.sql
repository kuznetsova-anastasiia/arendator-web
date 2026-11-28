CREATE TYPE "LivingWith" AS ENUM ('alone', 'partner', 'children', 'friends');

CREATE TYPE "Pets" AS ENUM ('none', 'cat', 'dog', 'other');

CREATE TYPE "Smoking" AS ENUM ('non_smoker', 'balcony', 'smoker');

CREATE TYPE "Occupation" AS ENUM ('employed', 'student', 'freelance', 'other');

ALTER TABLE "users" ADD COLUMN     "avatar_key" TEXT;

CREATE TABLE "tenant_profiles" (
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "birth_date" DATE NOT NULL,
    "living_with" "LivingWith" NOT NULL,
    "people_count" INTEGER NOT NULL,
    "pets" "Pets" NOT NULL,
    "pets_comment" TEXT,
    "smoking" "Smoking" NOT NULL,
    "occupation" "Occupation",
    "about" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_profiles_pkey" PRIMARY KEY ("user_id")
);

CREATE TABLE "agent_profiles" (
    "user_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "agency" TEXT,
    "experience_years" INTEGER,
    "about" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agent_profiles_pkey" PRIMARY KEY ("user_id")
);

ALTER TABLE "tenant_profiles" ADD CONSTRAINT "tenant_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "agent_profiles" ADD CONSTRAINT "agent_profiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
