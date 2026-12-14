import { defineConfig } from "@neon/config/v1";

// Seeded by `neon config init --from-branch` from production.
// The AI Gateway is not readable from a branch (always available, credential-gated), so add
// `aiGateway: true` if the policy should declare it.
export default defineConfig({
  auth: true,
  // Photos uploaded in the admin. Public read, so storefront images need no signed URL.
  buckets: {
    media: { access: "public_read" },
  },
});
