-- Products shown in the shop but not for sale yet.
ALTER TABLE "Product" ADD COLUMN "comingSoon" BOOLEAN NOT NULL DEFAULT false;
