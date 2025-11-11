import { findMCPs } from './dist/services/mcp-finder.js';

console.log('Testing MCP search functionality...\n');

try {
  const results = await findMCPs('filesystem', {
    maxResults: 3,
    verbose: true,
    sources: {
      enableNpm: true,
      enableGitHub: true,
      enableLocal: true
    }
  });

  console.log('\n=== Search Results ===');
  console.log('Found', results.length, 'MCPs:');
  results.forEach((mcp, i) => {
    console.log(`\n${i+1}. ${mcp.name}`);
    console.log(`   Description: ${mcp.description.substring(0, 80)}...`);
    console.log(`   Source: ${mcp.source}`);
    console.log(`   Version: ${mcp.version}`);
    console.log(`   Installed: ${mcp.installed}`);
    if (mcp.similarityScore !== undefined) {
      console.log(`   Match Score: ${(mcp.similarityScore * 100).toFixed(1)}%`);
    }
  });

  console.log('\n✓ Search functionality working correctly!');
  process.exit(0);
} catch (error) {
  console.error('\n✗ Search failed:', error.message);
  console.error(error.stack);
  process.exit(1);
}
