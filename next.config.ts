import type { NextConfig } from "next";

import { CONSULTING_BASE_PATH } from "./lib/routing";

// The consulting track is served by the Workbench server under /consulting (one origin, one sign-in).
const nextConfig: NextConfig = {
  basePath: CONSULTING_BASE_PATH,
};

export default nextConfig;
