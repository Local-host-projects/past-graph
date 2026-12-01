import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Default (no persistent cache). The app is session/user driven and uses no
// ISR, so an R2 incremental cache isn't needed. If ISR is added later:
//   1. create an R2 bucket
//   2. bind it as NEXT_INC_CACHE_R2_BUCKET in wrangler.jsonc
//   3. set `incrementalCache: r2IncrementalCache` below.
export default defineCloudflareConfig({});
