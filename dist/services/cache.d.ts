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
import { MCPSearchResult } from '../types/mcp-search.js';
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
export declare class Cache<T> {
    private cache;
    private ttl;
    private maxSize;
    private enablePersistence;
    private persistenceDir;
    private verbose;
    private stats;
    /**
     * Create a new cache instance
     *
     * @param config - Cache configuration options
     */
    constructor(config?: CacheConfig);
    /**
     * Generate cache key from search query
     *
     * Creates a consistent hash key from a search query string.
     * Normalizes the query (lowercase, trim) before hashing.
     *
     * @param query - Search query string
     * @returns Hash key for the query
     */
    static generateKey(query: string): string;
    /**
     * Check if an entry has expired
     *
     * @param entry - Cache entry to check
     * @returns true if entry has expired
     */
    private isExpired;
    /**
     * Evict least recently used entry
     *
     * Finds the entry with the oldest lastAccessedAt timestamp
     * and removes it from the cache.
     *
     * @returns true if an entry was evicted
     */
    private evictLRU;
    /**
     * Clean up expired entries
     *
     * Removes all expired entries from the cache.
     * Called automatically on get/set operations.
     *
     * @returns Number of entries removed
     */
    private cleanupExpired;
    /**
     * Get value from cache
     *
     * Returns the cached value if it exists and hasn't expired.
     * Updates access time and count for LRU tracking.
     *
     * @param key - Cache key
     * @returns Cached value or null if not found/expired
     */
    get(key: string): T | null;
    /**
     * Set value in cache
     *
     * Stores a value in the cache with current timestamp.
     * If cache is full, evicts least recently used entry first.
     *
     * @param key - Cache key
     * @param value - Value to cache
     */
    set(key: string, value: T): void;
    /**
     * Check if key exists in cache (without accessing it)
     *
     * @param key - Cache key
     * @returns true if key exists and hasn't expired
     */
    has(key: string): boolean;
    /**
     * Delete specific entry from cache
     *
     * @param key - Cache key to delete
     * @returns true if entry was deleted
     */
    delete(key: string): boolean;
    /**
     * Clear all entries from cache
     */
    clear(): void;
    /**
     * Get current cache statistics
     *
     * @returns Cache statistics including hit rate
     */
    getStats(): CacheStats;
    /**
     * Reset statistics (but keep cached data)
     */
    resetStats(): void;
    /**
     * Save cache to file system
     *
     * Serializes the cache and saves it to disk for persistence.
     * Only works if persistence is enabled.
     *
     * @param filename - Optional filename (default: cache.json)
     * @returns Promise that resolves when save is complete
     */
    save(filename?: string): Promise<void>;
    /**
     * Load cache from file system
     *
     * Deserializes cache from disk and loads it into memory.
     * Only works if persistence is enabled.
     *
     * @param filename - Optional filename (default: cache.json)
     * @returns Promise that resolves when load is complete
     */
    load(filename?: string): Promise<void>;
    /**
     * Get all cache keys
     *
     * @returns Array of cache keys (excludes expired entries)
     */
    keys(): string[];
    /**
     * Get cache size (number of entries)
     *
     * @returns Current number of cache entries
     */
    size(): number;
}
/**
 * Get or create the global cache instance
 *
 * @param config - Cache configuration (only used on first call)
 * @returns Global cache instance
 */
export declare function getGlobalCache(config?: CacheConfig): Cache<MCPSearchResult[]>;
/**
 * Reset the global cache instance
 *
 * Useful for testing or when you need a fresh cache.
 */
export declare function resetGlobalCache(): void;
/**
 * Default export
 */
export default Cache;
//# sourceMappingURL=cache.d.ts.map