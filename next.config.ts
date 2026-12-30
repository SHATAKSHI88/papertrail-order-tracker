import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Stop `next dev` from adding AGENTS.md to the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
