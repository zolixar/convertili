#!/usr/bin/env node

/**
 * Convertili - Production Build Script
 * Minifies JavaScript files for production deployment
 */

const terser = require('terser');
const fs = require('fs');
const path = require('path');

// Color output for terminal
const colors = {
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  reset: '\x1b[0m'
};

/**
 * Minify a JavaScript file
 * @param {string} inputPath - Source file path
 * @param {string} outputPath - Minified output path
 * @returns {Promise<{original: number, minified: number}>} File sizes
 */
async function minifyFile(inputPath, outputPath) {
  try {
    const code = fs.readFileSync(inputPath, 'utf8');
    const originalSize = code.length;
    
    const result = await terser.minify(code, {
      compress: {
        dead_code: true,
        drop_console: false, // Keep console for debugging (controlled by debug flag)
        drop_debugger: true,
        passes: 2
      },
      mangle: {
        keep_classnames: true, // Keep class names for debugging
        keep_fnames: true      // Keep function names for stack traces
      },
      format: {
        comments: false // Remove comments
      },
      sourceMap: {
        filename: path.basename(outputPath),
        url: path.basename(outputPath) + '.map'
      }
    });
    
    if (result.error) {
      throw result.error;
    }
    
    // Write minified file
    fs.writeFileSync(outputPath, result.code);
    
    // Write source map
    if (result.map) {
      fs.writeFileSync(outputPath + '.map', result.map);
    }
    
    const minifiedSize = result.code.length;
    const reduction = ((1 - minifiedSize / originalSize) * 100).toFixed(1);
    
    console.log(`${colors.green}✓${colors.reset} ${inputPath}`);
    console.log(`  → ${outputPath}`);
    console.log(`  ${originalSize.toLocaleString()} → ${minifiedSize.toLocaleString()} bytes (${reduction}% smaller)`);
    
    return { original: originalSize, minified: minifiedSize };
  } catch (error) {
    console.error(`${colors.red}✗${colors.reset} Error minifying ${inputPath}:`, error.message);
    throw error;
  }
}

/**
 * Build production version
 */
async function build() {
  console.log(`\n${colors.yellow}Building Convertili for production...${colors.reset}\n`);
  
  const filesToMinify = [
    { input: 'dist/content.js', output: 'dist/content.min.js' },
    { input: 'dist/background.js', output: 'dist/background.min.js' },
    { input: 'dist/popup.js', output: 'dist/popup.min.js' }
  ];
  
  let totalOriginal = 0;
  let totalMinified = 0;
  
  // Minify all files
  for (const file of filesToMinify) {
    const sizes = await minifyFile(file.input, file.output);
    totalOriginal += sizes.original;
    totalMinified += sizes.minified;
  }
  
  // Update manifest for production
  console.log(`\n${colors.yellow}Creating production manifest...${colors.reset}`);
  const manifest = JSON.parse(fs.readFileSync('dist/manifest.json', 'utf8'));
  
  // Update to use minified files
  manifest.content_scripts[0].js = ['content.min.js'];
  manifest.background.service_worker = 'background.min.js';
  
  // Write production manifest
  fs.writeFileSync('dist/manifest.production.json', JSON.stringify(manifest, null, 2));
  console.log(`${colors.green}✓${colors.reset} dist/manifest.production.json`);
  
  // Summary
  const totalReduction = ((1 - totalMinified / totalOriginal) * 100).toFixed(1);
  console.log(`\n${colors.green}Build complete!${colors.reset}`);
  console.log(`Total: ${totalOriginal.toLocaleString()} → ${totalMinified.toLocaleString()} bytes (${totalReduction}% reduction)`);
  console.log(`\n${colors.yellow}Next steps:${colors.reset}`);
  console.log(`1. Copy dist/manifest.production.json to dist/manifest.json for production`);
  console.log(`2. Load the dist/ folder in Chrome to test minified version`);
  console.log(`3. Use source maps (*.min.js.map) for debugging\n`);
}

// Run build
build().catch(error => {
  console.error(`\n${colors.red}Build failed:${colors.reset}`, error);
  process.exit(1);
});
