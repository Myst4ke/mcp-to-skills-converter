/**
 * Search Result Cache
 *
 * In-memory cache with TTL support for MCP search results.
 * Features:
 * - Time-to-live (TTL) expiration (default 24 hours)
 * - LRU eviction policy when max size reached
 * - Cache statistics tracking (hits, misses)
 * - Optional file system persistence
 * - Configurable max size (default 1000 entries)
 *
 * @module cache
 */

import { createHash } from 'crypto';
import { writeFile, readFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';
import { MCPSearchResult } from '../types/mcp-search.js';

/**
 * Cache entry with metadata
 */
interface CacheEntry<T> {
  /** Cached value */
  value: T;
  /** Timestamp when entry was created (ms since epoch) */
  createdAt: number;
  /** Timestamp when entry was last accessed (ms since epoch) */
  lastAccessedAt: number;
  /** Number of times this entry has been accessed */
  accessCount: number;
}

/**
 * Cache statistics
 */
export interface CacheStats {
  /** Total number of cache hits */
  hits: number;
  /** Total number of cache misses */
  misses: number;
  /** Current number of entries in cache */
  size: number;
  /** Hit rate as percentage (0-100) */
  hitRate: number;
  /** Total number of entries evicted */
  evictions: number;
  /** Total number of entries expired */
  expirations: number;
}

/**
 * Cache configuration options
 */
export interface CacheConfig {
  /** Time-to-live in milliseconds (default: 24 hours) */
  ttl?: number;
  /** Maximum number of entries (default: 1000) */
  maxSize?: number;
  /** Enable file system persistence (default: false) */
  enablePersistence?: boolean;
  /** Directory for persistence files (default: .cache) */
  persistenceDir?: string;
  /** Enable verbose logging (default: false) */
  verbose?: boolean;
}

/**
 * Serializable cache data for persistence
 */
interface CacheSnapshot {
  version: string;
  timestamp: number;
  entries: Array<{
    key: string;
    value: MCPSearchResult[];
    createdAt: number;
    lastAccessedAt: number;
    accessCount: number;
  }>;
}

/**
 * In-memory cache with TTL and LRU eviction
 *
 * Implements a cache with time-based expiration and Least Recently Used (LRU)
 * eviction policy. When the cache reaches max size, the least recently accessed
 * entry is removed to make room for new entries.
 *
 * @template T - Type of values stored in cache
 *
 * @example
 * ```typescript
 * // Create cache with 24-hour TTL and max 1000 entries
 * const cache = new Cache<MCPSearchResult[]>({
 *   ttl: 24 * 60 * 60 * 1000,
 *   maxSize: 1000
 * });
 *
 * // Store search results
 * const results = await searchMCPs('filesystem');
 * cache.set('filesystem', results);
 *
 * // Retrieve cached results
 * const cached = cache.get('filesystem');
 * if (cached) {
 *   console.log('Cache hit!', cached);
 * }
 *
 * // View statistics
 * const stats = cache.getStats();
 * console.log(`Hit rate: ${stats.hitRate}%`);
 * ```
 */
export class Cache<T> {
  private cache: Map<string, CacheEntry<T>>;
  private ttl: number;
  private maxSize: number;
  private enablePersistence: boolean;
  private persistenceDir: string;
  private verbose: boolean;

  // Statistics
  private stats = {
    hits: 0,
    misses: 0,
    evictions: 0,
    expirations: 0,
  };

  /**
   * Create a new cache instance
   *
   * @param config - Cache configuration options
   */
  constructor(config: CacheConfig = {}) {
    this.cache = new Map();
    this.ttl = config.ttl ?? 24 * 60 * 60 * 1000; // 24 hours default
    this.maxSize = config.maxSize ?? 1000;
    this.enablePersistence = config.enablePersistence ?? false;
    this.persistenceDir = config.persistenceDir ?? '.cache';
    this.verbose = config.verbose ?? false;

    if (this.verbose) {
      console.log('[Cache] Initialized with:', {
        ttl: `${this.ttl / 1000 / 60 / 60}h`,
        maxSize: this.maxSize,
        persistence: this.enablePersistence,
      });
    }
  }

  /**
   * Generate cache key from search query
   *
   * Creates a consistent hash key from a search query string.
   * Normalizes the query (lowercase, trim) before hashing.
   *
   * @param query - Search query string
   * @returns Hash key for the query
   */
  static generateKey(query: string): string {
    const normalized = query.toLowerCase().trim();
    return createHash('sha256').update(normalized).digest('hex').substring(0, 16);
  }

  /**
   * Check if an entry has expired
   *
   * @param entry - Cache entry to check
   * @returns true if entry has expired
   */
  private isExpired(entry: CacheEntry<T>): boolean {
    const age = Date.now() - entry.createdAt;
    return age > this.ttl;
  }

  /**
   * Evict least recently used entry
   *
   * Finds the entry with the oldest lastAccessedAt timestamp
   * and removes it from the cache.
   *
   * @returns true if an entry was evicted
   */
  private evictLRU(): boolean {
    if (this.cache.size === 0) {
      return false;
    }

    let lruKey: string | null = null;
    let lruTime = Infinity;

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessedAt < lruTime) {
        lruTime = entry.lastAccessedAt;
        lruKey = key;
      }
    }

    if (lruKey !== null) {
      this.cache.delete(lruKey);
      this.stats.evictions++;

      if (this.verbose) {
        console.log(`[Cache] Evicted LRU entry: ${lruKey}`);
      }

      return true;
    }

    return false;
  }

  /**
   * Clean up expired entries
   *
   * Removes all expired entries from the cache.
   * Called automatically on get/set operations.
   *
   * @returns Number of entries removed
   */
  private cleanupExpired(): number {
    // const before = this.cache.size; // Tracked but not used
    const expiredKeys: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (this.isExpired(entry)) {
        expiredKeys.push(key);
      }
    }

    for (const key of expiredKeys) {
      this.cache.delete(key);
    }

    const removed = expiredKeys.length;
    if (removed > 0) {
      this.stats.expirations += removed;

      if (this.verbose) {
        console.log(`[Cache] Cleaned up ${removed} expired entries`);
      }
    }

    return removed;
  }

  /**
   * Get value from cache
   *
   * Returns the cached value if it exists and hasn't expired.
   * Updates access time and count for LRU tracking.
   *
   * @param key - Cache key
   * @returns Cached value or null if not found/expired
   */
  get(key: string): T | null {
    // Clean up expired entries periodically
    this.cleanupExpired();

    const entry = this.cache.get(key);

    if (!entry) {
      this.stats.misses++;
      if (this.verbose) {
        console.log(`[Cache] Miss: ${key}`);
      }
      return null;
    }

    // Check if expired
    if (this.isExpired(entry)) {
      this.cache.delete(key);
      this.stats.expirations++;
      this.stats.misses++;
      if (this.verbose) {
        console.log(`[Cache] Expired: ${key}`);
      }
      return null;
    }

    // Update access metadata for LRU
    entry.lastAccessedAt = Date.now();
    entry.accessCount++;

    this.stats.hits++;
    if (this.verbose) {
      console.log(`[Cache] Hit: ${key} (accessed ${entry.accessCount} times)`);
    }

    return entry.value;
  }

  /**
   * Set value in cache
   *
   * Stores a value in the cache with current timestamp.
   * If cache is full, evicts least recently used entry first.
   *
   * @param key - Cache key
   * @param value - Value to cache
   */
  set(key: string, value: T): void {
    // Clean up expired entries first
    this.cleanupExpired();

    // Check if we need to evict
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      this.evictLRU();
    }

    const now = Date.now();
    this.cache.set(key, {
      value,
      createdAt: now,
      lastAccessedAt: now,
      accessCount: 0,
    });

    if (this.verbose) {
      console.log(`[Cache] Set: ${key} (size: ${this.cache.size}/${this.maxSize})`);
    }
  }

  /**
   * Check if key exists in cache (without accessing it)
   *
   * @param key - Cache key
   * @returns true if key exists and hasn't expired
   */
  has(key: string): boolean {
    const entry = this.cache.get(key);
    if (!entry) {
      return false;
    }
    return !this.isExpired(entry);
  }

  /**
   * Delete specific entry from cache
   *
   * @param key - Cache key to delete
   * @returns true if entry was deleted
   */
  delete(key: string): boolean {
    return this.cache.delete(key);
  }

  /**
   * Clear all entries from cache
   */
  clear(): void {
    this.cache.clear();
    if (this.verbose) {
      console.log('[Cache] Cleared all entries');
    }
  }

  /**
   * Get current cache statistics
   *
   * @returns Cache statistics including hit rate
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? (this.stats.hits / total) * 100 : 0;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      size: this.cache.size,
      hitRate: Math.round(hitRate * 100) / 100, // Round to 2 decimals
      evictions: this.stats.evictions,
      expirations: this.stats.expirations,
    };
  }

  /**
   * Reset statistics (but keep cached data)
   */
  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      expirations: 0,
    };

    if (this.verbose) {
      console.log('[Cache] Statistics reset');
    }
  }

  /**
   * Save cache to file system
   *
   * Serializes the cache and saves it to disk for persistence.
   * Only works if persistence is enabled.
   *
   * @param filename - Optional filename (default: cache.json)
   * @returns Promise that resolves when save is complete
   */
  async save(filename = 'cache.json'): Promise<void> {
    if (!this.enablePersistence) {
      if (this.verbose) {
        console.log('[Cache] Persistence not enabled, skipping save');
      }
      return;
    }

    try {
      // Ensure directory exists
      if (!existsSync(this.persistenceDir)) {
        await mkdir(this.persistenceDir, { recursive: true });
      }

      // Create snapshot
      const entries = Array.from(this.cache.entries())
        .filter(([_, entry]) => !this.isExpired(entry))
        .map(([key, entry]) => ({
          key,
          value: entry.value as MCPSearchResult[],
          createdAt: entry.createdAt,
          lastAccessedAt: entry.lastAccessedAt,
          accessCount: entry.accessCount,
        }));

      const snapshot: CacheSnapshot = {
        version: '1.0',
        timestamp: Date.now(),
        entries,
      };

      // Write to file
      const filepath = join(this.persistenceDir, filename);
      await writeFile(filepath, JSON.stringify(snapshot, null, 2), 'utf-8');

      if (this.verbose) {
        console.log(`[Cache] Saved ${entries.length} entries to ${filepath}`);
      }
    } catch (error) {
      console.error('[Cache] Failed to save cache:', error);
      throw error;
    }
  }

  /**
   * Load cache from file system
   *
   * Deserializes cache from disk and loads it into memory.
   * Only works if persistence is enabled.
   *
   * @param filename - Optional filename (default: cache.json)
   * @returns Promise that resolves when load is complete
   */
  async load(filename = 'cache.json'): Promise<void> {
    if (!this.enablePersistence) {
      if (this.verbose) {
        console.log('[Cache] Persistence not enabled, skipping load');
      }
      return;
    }

    try {
      const filepath = join(this.persistenceDir, filename);

      if (!existsSync(filepath)) {
        if (this.verbose) {
          console.log(`[Cache] No cache file found at ${filepath}`);
        }
        return;
      }

      // Read file
      const data = await readFile(filepath, 'utf-8');
      const snapshot: CacheSnapshot = JSON.parse(data);

      if (snapshot.version !== '1.0') {
        console.warn(`[Cache] Unknown cache version: ${snapshot.version}`);
        return;
      }

      // Load entries (skip expired ones)
      let loaded = 0;
      const now = Date.now();

      for (const item of snapshot.entries) {
        const age = now - item.createdAt;
        if (age <= this.ttl) {
          this.cache.set(item.key, {
            value: item.value as T,
            createdAt: item.createdAt,
            lastAccessedAt: item.lastAccessedAt,
            accessCount: item.accessCount,
          });
          loaded++;
        }
      }

      if (this.verbose) {
        console.log(
          `[Cache] Loaded ${loaded}/${snapshot.entries.length} entries from ${filepath}`
        );
      }
    } catch (error) {
      console.error('[Cache] Failed to load cache:', error);
      // Don't throw - continue with empty cache
    }
  }

  /**
   * Get all cache keys
   *
   * @returns Array of cache keys (excludes expired entries)
   */
  keys(): string[] {
    const keys: string[] = [];
    for (const [key, entry] of this.cache.entries()) {
      if (!this.isExpired(entry)) {
        keys.push(key);
      }
    }
    return keys;
  }

  /**
   * Get cache size (number of entries)
   *
   * @returns Current number of cache entries
   */
  size(): number {
    return this.cache.size;
  }
}

/**
 * Singleton cache instance for MCP search results
 */
let globalCache: Cache<MCPSearchResult[]> | null = null;

/**
 * Get or create the global cache instance
 *
 * @param config - Cache configuration (only used on first call)
 * @returns Global cache instance
 */
export function getGlobalCache(
  config?: CacheConfig
): Cache<MCPSearchResult[]> {
  if (!globalCache) {
    globalCache = new Cache<MCPSearchResult[]>(config);
  }
  return globalCache;
}

/**
 * Reset the global cache instance
 *
 * Useful for testing or when you need a fresh cache.
 */
export function resetGlobalCache(): void {
  globalCache = null;
}

/**
 * Default export
 */
export default Cache;
