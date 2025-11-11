/**
 * Demo script to test MCP Finder functionality
 *
 * Usage:
 *   node demo-search.js [search-query]
 *
 * Examples:
 *   node demo-search.js mcp
 *   node demo-search.js filesystem
 *   node demo-search.js slack
 */

import { findMCPs } from './dist/services/mcp-finder.js';

const query = process.argv[2] || 'mcp';

console.log(`\n🔍 MCP Finder Demo`);
console.log(`${'='.repeat(60)}\n`);
console.log(`Searching for: "${query}"\n`);

try {
  const results = await findMCPs(query, {
    maxResults: 5,
    verbose: false,
    sources: {
      enableNpm: true,
      enableGitHub: true,
      enableLocal: true
    }
  });

  if (results.length === 0) {
    console.log('❌ No MCPs found matching your query.');
    console.log('\n💡 Try:');
    console.log('   - A different search term');
    console.log('   - A broader query like "mcp" or "server"');
    console.log('   - Check if the MCP exists in npm registry');
  } else {
    console.log(`✅ Found ${results.length} MCP(s):\n`);

    results.forEach((mcp, index) => {
      console.log(`${index + 1}. ${mcp.name}`);
      console.log(`   📝 ${mcp.description.substring(0, 100)}${mcp.description.length > 100 ? '...' : ''}`);
      console.log(`   📦 Source: ${mcp.source.toUpperCase()}`);
      console.log(`   🏷️  Version: ${mcp.version}`);
      console.log(`   💾 Installed: ${mcp.installed ? '✓ Yes' : '✗ No'}`);

      if (mcp.similarityScore !== undefined) {
        const scorePercent = ((1 - mcp.similarityScore) * 100).toFixed(1);
        console.log(`   🎯 Match: ${scorePercent}%`);
      }

      if (mcp.metadata) {
        if (mcp.metadata.author) {
          console.log(`   👤 Author: ${mcp.metadata.author}`);
        }
        if (mcp.metadata.downloads) {
          console.log(`   📥 Downloads: ${mcp.metadata.downloads.toLocaleString()}`);
        }
      }

      console.log('');
    });
  }

  console.log('✅ MCP Finder is working correctly!\n');

} catch (error) {
  console.error('\n❌ Error during search:', error.message);

  if (error.message.includes('rate limit')) {
    console.log('\n💡 Tip: Set GITHUB_TOKEN in .env to increase rate limits');
  } else if (error.message.includes('network') || error.message.includes('timeout')) {
    console.log('\n💡 Tip: Check your internet connection');
  } else if (error.message.includes('invalid query')) {
    console.log('\n💡 Tip: Use a valid search query (1-100 characters)');
  }

  process.exit(1);
}
