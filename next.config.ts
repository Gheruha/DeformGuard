import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { "/api/experimental-preview": ["./assets/research/umka-november-2026-coherence.png"] },
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
};

export default nextConfig;
