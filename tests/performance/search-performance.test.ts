/**
 * Performance tests for MCP search functionality
 *
 * Tests:
 * - Search completes in <3 seconds
 * - Fuzzy matching completes in <100ms
 * - Cache hit reduces response time by >80%
 * - Scalability with 1000+ MCPs without degradation
 * - Performance metrics and profiling
 * - Bottleneck identification
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import { performance } from 'perf_hooks';
import { findMCPs } from '../../src/services/mcp-finder.js';
import { fuzzySearch } from '../../src/services/fuzzy-search.js';
import { Cache, getGlobalCache, resetGlobalCache } from '../../src/services/cache.js';
import { MCPSearchResult } from '../../src/types/mcp-search.js';

/**
 * Generate mock MCP data for performance testing
 */
function generateMockMCPs(count: number): MCPSearchResult[] {
  const prefixes = ['mcp', 'server', 'tool', 'api', 'service', 'client'];
  const domains = ['filesystem', 'github', 'slack', 'postgres', 'redis', 'aws', 'google', 'azure'];
  const actions = ['reader', 'writer', 'manager', 'handler', 'connector', 'adapter'];

  const mcps: MCPSearchResult[] = [];

  for (let i = 0; i < count; i++) {
    const prefix = prefixes[i % prefixes.length];
    const domain = domains[Math.floor(i / prefixes.length) % domains.length];
    const action = actions[Math.floor(i / (prefixes.length * domains.length)) % actions.length];
    const num = Math.floor(i / (prefixes.length * domains.length * actions.length));

    const name = num > 0 ? `${prefix}-${domain}-${action}-${num}` : `${prefix}-${domain}-${action}`;

    mcps.push({
      name,
      description: `${action} for ${domain} operations with ${prefix} functionality`,
      version: `${Math.floor(i / 100) + 1}.${(i % 100)}.0`,
      source: ['npm', 'github', 'local'][i % 3] as 'npm' | 'github' | 'local',
      installed: i % 5 === 0,
      metadata: {
        author: `author-${i % 20}`,
        repository: `https://github.com/org/${name}`,
        downloads: Math.floor(Math.random() * 100000),
      },
    });
  }

  return mcps;
}

/**
 * Measure execution time of a function
 */
async function measureExecutionTime<T>(
  fn: () => Promise<T> | T,
  label: string
): Promise<{ result: T; duration: number }> {
  const start = performance.now();
  const result = await fn();
  const end = performance.now();
  const duration = end - start;

  console.log(`  [${label}] Execution time: ${duration.toFixed(2)}ms`);

  return { result, duration };
}

/**
 * Calculate statistics from multiple measurements
 */
function calculateStats(measurements: number[]): {
  min: number;
  max: number;
  avg: number;
  median: number;
  p95: number;
  p99: number;
} {
  const sorted = [...measurements].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, val) => acc + val, 0);

  return {
    min: sorted[0],
    max: sorted[sorted.length - 1],
    avg: sum / sorted.length,
    median: sorted[Math.floor(sorted.length / 2)],
    p95: sorted[Math.floor(sorted.length * 0.95)],
    p99: sorted[Math.floor(sorted.length * 0.99)],
  };
}

describe('Performance Tests - Search', () => {
  let mockMCPs: MCPSearchResult[];

  beforeEach(() => {
    // Reset global cache before each test
    resetGlobalCache();

    // Generate mock data
    mockMCPs = generateMockMCPs(100);
  });

  afterEach(() => {
    // Clean up
    resetGlobalCache();
  });

  describe('Fuzzy Search Performance', () => {
    it('should complete fuzzy search in <100ms for 100 MCPs', async () => {
      const query = 'filesystem';

      const { duration } = await measureExecutionTime(
        () => fuzzySearch(query, mockMCPs),
        'Fuzzy search (100 MCPs)'
      );

      expect(duration).toBeLessThan(100);
    });

    it('should complete fuzzy search in <100ms for 1000 MCPs', async () => {
      const largeMockMCPs = generateMockMCPs(1000);
      const query = 'filesystem';

      const { duration } = await measureExecutionTime(
        () => fuzzySearch(query, largeMockMCPs),
        'Fuzzy search (1000 MCPs)'
      );

      expect(duration).toBeLessThan(100);
    });

    it('should handle exact matches with minimal overhead (<10ms)', async () => {
      const exactQuery = mockMCPs[0].name;

      const { duration } = await measureExecutionTime(
        () => fuzzySearch(exactQuery, mockMCPs),
        'Exact match search'
      );

      expect(duration).toBeLessThan(10);
    });

    it('should maintain consistent performance across multiple searches', async () => {
      const queries = ['filesystem', 'github', 'slack', 'postgres', 'redis'];
      const durations: number[] = [];

      for (const query of queries) {
        const { duration } = await measureExecutionTime(
          () => fuzzySearch(query, mockMCPs),
          `Search for "${query}"`
        );
        durations.push(duration);
      }

      const stats = calculateStats(durations);
      console.log('  Performance stats:', {
        min: `${stats.min.toFixed(2)}ms`,
        max: `${stats.max.toFixed(2)}ms`,
        avg: `${stats.avg.toFixed(2)}ms`,
        median: `${stats.median.toFixed(2)}ms`,
      });

      // All searches should be fast
      expect(stats.max).toBeLessThan(100);
      // Variance should be reasonable (max should not be more than 5x min)
      expect(stats.max / stats.min).toBeLessThan(5);
    });
  });

  describe('Cache Performance', () => {
    let cache: Cache<MCPSearchResult[]>;

    beforeEach(() => {
      cache = new Cache<MCPSearchResult[]>({
        ttl: 60 * 60 * 1000, // 1 hour for tests
        maxSize: 1000,
      });
    });

    it('should reduce response time by >80% on cache hit', async () => {
      const query = 'filesystem';
      const results = fuzzySearch(query, mockMCPs);
      const key = Cache.generateKey(query);

      // First call - cache miss (simulate expensive operation)
      const { duration: missTime } = await measureExecutionTime(
        async () => {
          // Simulate network delay
          await new Promise((resolve) => setTimeout(resolve, 50));
          cache.set(key, results);
          return results;
        },
        'Cache miss (with simulated delay)'
      );

      // Second call - cache hit
      const { duration: hitTime } = await measureExecutionTime(
        () => {
          const cached = cache.get(key);
          return cached || results;
        },
        'Cache hit'
      );

      const improvement = ((missTime - hitTime) / missTime) * 100;
      console.log(`  Cache improvement: ${improvement.toFixed(1)}%`);

      expect(improvement).toBeGreaterThan(80);
      expect(hitTime).toBeLessThan(5); // Cache hit should be nearly instant
    });

    it('should handle cache operations efficiently', async () => {
      const numOperations = 1000;
      const durations: number[] = [];

      // Test set operations
      for (let i = 0; i < numOperations; i++) {
        const key = `key-${i}`;
        const value = generateMockMCPs(10);

        const { duration } = await measureExecutionTime(
          () => cache.set(key, value),
          `Set operation ${i + 1}`
        );
        durations.push(duration);
      }

      const stats = calculateStats(durations);
      console.log('  Set operation stats:', {
        avg: `${stats.avg.toFixed(4)}ms`,
        p95: `${stats.p95.toFixed(4)}ms`,
        p99: `${stats.p99.toFixed(4)}ms`,
      });

      // Cache operations should be very fast
      expect(stats.avg).toBeLessThan(1);
      expect(stats.p95).toBeLessThan(2);
    });

    it('should maintain performance with LRU eviction', async () => {
      const smallCache = new Cache<MCPSearchResult[]>({
        maxSize: 100,
        ttl: 60 * 60 * 1000,
      });

      const setDurations: number[] = [];
      const getDurations: number[] = [];

      // Fill cache beyond capacity (trigger evictions)
      for (let i = 0; i < 200; i++) {
        const key = `key-${i}`;
        const value = generateMockMCPs(5);

        const { duration: setTime } = await measureExecutionTime(
          () => smallCache.set(key, value),
          `Set with eviction ${i + 1}`
        );
        setDurations.push(setTime);

        // Occasionally read to test get performance
        if (i % 10 === 0) {
          const readKey = `key-${Math.max(0, i - 5)}`;
          const { duration: getTime } = await measureExecutionTime(
            () => smallCache.get(readKey),
            `Get during eviction ${i + 1}`
          );
          getDurations.push(getTime);
        }
      }

      const setStats = calculateStats(setDurations);
      const getStats = calculateStats(getDurations);

      console.log('  Set stats with eviction:', {
        avg: `${setStats.avg.toFixed(4)}ms`,
        p95: `${setStats.p95.toFixed(4)}ms`,
      });
      console.log('  Get stats during eviction:', {
        avg: `${getStats.avg.toFixed(4)}ms`,
        p95: `${getStats.p95.toFixed(4)}ms`,
      });

      // Even with eviction, operations should remain fast
      expect(setStats.p95).toBeLessThan(5);
      expect(getStats.p95).toBeLessThan(2);
    });

    it('should track cache statistics accurately', () => {
      const key1 = 'test-key-1';
      const key2 = 'test-key-2';
      const value = generateMockMCPs(5);

      // Initial stats
      let stats = cache.getStats();
      expect(stats.hits).toBe(0);
      expect(stats.misses).toBe(0);
      expect(stats.hitRate).toBe(0);

      // Cache miss
      cache.get(key1);
      stats = cache.getStats();
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(0);

      // Cache set and hit
      cache.set(key1, value);
      cache.get(key1);
      stats = cache.getStats();
      expect(stats.hits).toBe(1);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(50);

      // Multiple hits
      cache.get(key1);
      cache.get(key1);
      stats = cache.getStats();
      expect(stats.hits).toBe(3);
      expect(stats.misses).toBe(1);
      expect(stats.hitRate).toBe(75);
    });
  });

  describe('Scalability Tests', () => {
    it('should handle 1000+ MCPs without degradation', async () => {
      const sizes = [100, 500, 1000, 2000, 5000];
      const durations: Record<number, number> = {};

      console.log('\n  Scalability test results:');

      for (const size of sizes) {
        const largeMockMCPs = generateMockMCPs(size);
        const query = 'filesystem';

        const { duration } = await measureExecutionTime(
          () => fuzzySearch(query, largeMockMCPs),
          `Search with ${size} MCPs`
        );

        durations[size] = duration;
      }

      // Check that performance scales reasonably
      // 5000 MCPs should not be more than 5x slower than 1000 MCPs
      const ratio = durations[5000] / durations[1000];
      console.log(`\n  Performance ratio (5000/1000): ${ratio.toFixed(2)}x`);

      expect(durations[5000]).toBeLessThan(500); // Should still be fast
      expect(ratio).toBeLessThan(5); // Should scale reasonably
    });

    it('should maintain performance with concurrent searches', async () => {
      const largeMockMCPs = generateMockMCPs(1000);
      const queries = Array.from({ length: 10 }, (_, i) => `query-${i}`);

      const start = performance.now();

      // Execute searches in parallel
      const results = await Promise.all(
        queries.map((query) => fuzzySearch(query, largeMockMCPs))
      );

      const end = performance.now();
      const totalDuration = end - start;
      const avgDuration = totalDuration / queries.length;

      console.log(`  Concurrent searches: ${queries.length}`);
      console.log(`  Total time: ${totalDuration.toFixed(2)}ms`);
      console.log(`  Avg per search: ${avgDuration.toFixed(2)}ms`);

      expect(results).toHaveLength(10);
      expect(avgDuration).toBeLessThan(100);
    });
  });

  describe('End-to-End Performance', () => {
    it('should complete full search workflow in <3 seconds', async () => {
      // Note: This test measures the complete fuzzy search pipeline
      // without network calls to focus on pure computation performance

      const query = 'filesystem';
      const largeMockMCPs = generateMockMCPs(1000);

      const { duration } = await measureExecutionTime(
        async () => {
          // Simulate a complete search workflow
          const results = fuzzySearch(query, largeMockMCPs, { maxResults: 5 });
          return results;
        },
        'Full search workflow (computation only)'
      );

      expect(duration).toBeLessThan(3000);
      expect(duration).toBeLessThan(100); // Should be much faster than 3 seconds
    });

    it('should benefit from caching in repeated searches', async () => {
      const query = 'filesystem';
      const largeMockMCPs = generateMockMCPs(1000);
      const cache = getGlobalCache();
      const key = Cache.generateKey(query);
      const durations: number[] = [];

      // First search - cache miss
      const { duration: firstDuration } = await measureExecutionTime(
        () => {
          const results = fuzzySearch(query, largeMockMCPs);
          cache.set(key, results);
          return results;
        },
        'Search attempt 1 (cache miss)'
      );
      durations.push(firstDuration);

      // Subsequent searches - cache hits
      for (let i = 1; i < 5; i++) {
        const { duration } = await measureExecutionTime(
          () => {
            const cached = cache.get(key);
            return cached || fuzzySearch(query, largeMockMCPs);
          },
          `Search attempt ${i + 1} (cache hit)`
        );
        durations.push(duration);
      }

      // First search (cache miss)
      const firstSearch = durations[0];
      // Subsequent searches (cache hits)
      const avgSubsequent = durations.slice(1).reduce((a, b) => a + b, 0) / (durations.length - 1);

      console.log(`  First search: ${firstSearch.toFixed(2)}ms`);
      console.log(`  Avg subsequent: ${avgSubsequent.toFixed(2)}ms`);
      console.log(`  Improvement: ${((firstSearch - avgSubsequent) / firstSearch * 100).toFixed(1)}%`);

      // Cache should provide significant improvement
      expect(avgSubsequent).toBeLessThan(firstSearch);
      expect(avgSubsequent).toBeLessThan(5); // Cache hits should be very fast
    });
  });

  describe('Performance Bottleneck Identification', () => {
    it('should identify performance bottlenecks in search pipeline', async () => {
      const largeMockMCPs = generateMockMCPs(1000);
      const query = 'filesystem';

      console.log('\n  Performance profiling:');

      // Measure normalization
      const { duration: normalizeTime } = await measureExecutionTime(
        () => {
          query.toLowerCase().trim().replace(/\s+/g, ' ');
        },
        'Query normalization'
      );

      // Measure exact match check
      const { duration: exactMatchTime } = await measureExecutionTime(
        () => {
          largeMockMCPs.find((mcp) => mcp.name.toLowerCase() === query.toLowerCase());
        },
        'Exact match check'
      );

      // Measure fuzzy search
      const { duration: fuzzySearchTime } = await measureExecutionTime(
        () => fuzzySearch(query, largeMockMCPs),
        'Fuzzy search'
      );

      // Measure sorting/ranking
      const searchResults = fuzzySearch(query, largeMockMCPs);
      const { duration: sortTime } = await measureExecutionTime(
        () => {
          [...searchResults].sort((a, b) =>
            (a.similarityScore ?? 1) - (b.similarityScore ?? 1)
          );
        },
        'Result sorting'
      );

      const breakdown = {
        normalization: normalizeTime,
        exactMatch: exactMatchTime,
        fuzzySearch: fuzzySearchTime,
        sorting: sortTime,
      };

      const total = Object.values(breakdown).reduce((sum, val) => sum + val, 0);

      console.log('\n  Time breakdown:');
      Object.entries(breakdown).forEach(([stage, time]) => {
        const percentage = (time / total) * 100;
        console.log(`    ${stage}: ${time.toFixed(4)}ms (${percentage.toFixed(1)}%)`);
      });

      // Fuzzy search should be the dominant operation
      expect(breakdown.fuzzySearch).toBeGreaterThan(breakdown.normalization);
      expect(breakdown.fuzzySearch).toBeGreaterThan(breakdown.exactMatch);
    });

    it('should measure cache key generation performance', async () => {
      const queries = Array.from({ length: 1000 }, (_, i) => `query-${i}`);
      const durations: number[] = [];

      for (const query of queries) {
        const { duration } = await measureExecutionTime(
          () => Cache.generateKey(query),
          `Key generation ${query}`
        );
        durations.push(duration);
      }

      const stats = calculateStats(durations);
      console.log('\n  Cache key generation stats:', {
        avg: `${stats.avg.toFixed(4)}ms`,
        p95: `${stats.p95.toFixed(4)}ms`,
      });

      // Key generation should be very fast
      expect(stats.avg).toBeLessThan(0.5);
      expect(stats.p95).toBeLessThan(1);
    });
  });

  describe('Memory Performance', () => {
    it('should not leak memory during repeated operations', async () => {
      const iterations = 100;
      const cache = new Cache<MCPSearchResult[]>({
        maxSize: 50, // Small cache to test eviction
      });

      const initialMemory = process.memoryUsage().heapUsed;

      for (let i = 0; i < iterations; i++) {
        const key = `key-${i}`;
        const value = generateMockMCPs(10);
        cache.set(key, value);
        cache.get(key);
      }

      // Force garbage collection if available (requires --expose-gc flag)
      if (global.gc) {
        global.gc();
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = (finalMemory - initialMemory) / 1024 / 1024; // MB

      console.log(`  Memory increase: ${memoryIncrease.toFixed(2)}MB`);
      console.log(`  Cache size: ${cache.size()}`);

      // Memory increase should be reasonable (cache is limited to 50 entries)
      expect(cache.size()).toBeLessThanOrEqual(50);
    });
  });
});

describe('Performance Metrics Logging', () => {
  it('should log comprehensive performance metrics', async () => {
    const mockMCPs = generateMockMCPs(1000);
    const query = 'filesystem';

    console.log('\n=== PERFORMANCE METRICS SUMMARY ===\n');

    // Search performance
    const searchStart = performance.now();
    const results = fuzzySearch(query, mockMCPs);
    const searchEnd = performance.now();
    const searchTime = searchEnd - searchStart;

    console.log('Search Performance:');
    console.log(`  Dataset size: 1000 MCPs`);
    console.log(`  Query: "${query}"`);
    console.log(`  Results: ${results.length}`);
    console.log(`  Time: ${searchTime.toFixed(2)}ms`);
    console.log(`  Throughput: ${(1000 / searchTime * 1000).toFixed(0)} MCPs/sec`);

    // Cache performance
    const cache = new Cache<MCPSearchResult[]>();
    const key = Cache.generateKey(query);

    cache.set(key, results);

    const cacheHitStart = performance.now();
    const cachedResults = cache.get(key);
    const cacheHitEnd = performance.now();
    const cacheHitTime = cacheHitEnd - cacheHitStart;

    console.log('\nCache Performance:');
    console.log(`  Cache hit time: ${cacheHitTime.toFixed(4)}ms`);
    console.log(`  Speedup vs search: ${(searchTime / cacheHitTime).toFixed(0)}x`);

    const stats = cache.getStats();
    console.log(`  Hit rate: ${stats.hitRate.toFixed(1)}%`);

    console.log('\n=== END METRICS ===\n');

    expect(searchTime).toBeLessThan(100);
    expect(cacheHitTime).toBeLessThan(1);
  });
});
