import { defineCloudflareConfig } from '@opennextjs/cloudflare'
import r2IncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache'
import { withRegionalCache } from '@opennextjs/cloudflare/overrides/incremental-cache/regional-cache'
import doQueue from '@opennextjs/cloudflare/overrides/queue/do-queue'
import doShardedTagCache from '@opennextjs/cloudflare/overrides/tag-cache/do-sharded-tag-cache'

// Bản chạy trên Cloudflare Workers. Bộ đệm của Next.js (unstable_cache, revalidatePath, ảnh chia sẻ) nằm ở kho R2;
// việc làm mới theo giờ và theo nhãn do Durable Objects điều phối, không phải tạo cơ sở dữ liệu riêng.
export default defineCloudflareConfig({
  incrementalCache: withRegionalCache(r2IncrementalCache, { mode: 'long-lived' }),
  queue: doQueue,
  tagCache: doShardedTagCache({ baseShardSize: 4 }),
})
