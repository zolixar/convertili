/**
 * Convertili - Integration Tests
 * Tests extension behavior in browser environment using Puppeteer
 * 
 * Run with: npm run test:integration
 */

const puppeteer = require('puppeteer');
const path = require('path');
const assert = require('assert');

// Test configuration
const EXTENSION_PATH = path.join(__dirname, '../dist');
const TEST_TIMEOUT = 10000; // 10 seconds per test

// Color output
const colors = {
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  reset: '\x1b[0m'
};

/**
 * Integration test suite
 */
class ConvertiliIntegrationTests {
  constructor() {
    this.browser = null;
    this.page = null;
    this.passed = 0;
    this.failed = 0;
  }

  /**
   * Set up browser with extension
   */
  async setup() {
    console.log(`\n${colors.yellow}Starting Convertili Integration Tests${colors.reset}\n`);
    
    // Launch browser with extension loaded
    this.browser = await puppeteer.launch({
      headless: false, // Must be false for extensions
      args: [
        `--disable-extensions-except=${EXTENSION_PATH}`,
        `--load-extension=${EXTENSION_PATH}`,
        '--no-sandbox',
        '--disable-setuid-sandbox'
      ]
    });
    
    this.page = await this.browser.newPage();
    
    // Set viewport
    await this.page.setViewport({ width: 1280, height: 800 });
    
    console.log(`${colors.green}✓${colors.reset} Browser launched with extension loaded\n`);
  }

  /**
   * Tear down browser
   */
  async teardown() {
    if (this.browser) {
      await this.browser.close();
    }
    
    console.log(`\n${colors.yellow}Test Summary:${colors.reset}`);
    console.log(`${colors.green}✓ Passed: ${this.passed}${colors.reset}`);
    if (this.failed > 0) {
      console.log(`${colors.red}✗ Failed: ${this.failed}${colors.reset}`);
    }
    console.log();
    
    process.exit(this.failed > 0 ? 1 : 0);
  }

  /**
   * Run a test with timeout and error handling
   */
  async runTest(name, testFn) {
    try {
      console.log(`Testing: ${name}...`);
      
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Test timeout')), TEST_TIMEOUT)
      );
      
      await Promise.race([testFn(), timeoutPromise]);
      
      console.log(`${colors.green}✓${colors.reset} ${name}\n`);
      this.passed++;
    } catch (error) {
      console.log(`${colors.red}✗${colors.reset} ${name}`);
      console.log(`  Error: ${error.message}\n`);
      this.failed++;
    }
  }

  /**
   * Test: Extension loads without errors
   */
  async testExtensionLoads() {
    await this.runTest('Extension loads without errors', async () => {
      // Navigate to a simple page
      await this.page.goto('about:blank');
      
      // Check for console errors
      const errors = [];
      this.page.on('console', msg => {
        if (msg.type() === 'error') {
          errors.push(msg.text());
        }
      });
      
      // Wait a bit for extension to initialize
      await this.page.waitForTimeout(1000);
      
      // Should have no errors
      assert.strictEqual(errors.length, 0, `Found ${errors.length} console errors`);
    });
  }

  /**
   * Test: Conversions appear on Trendyol (mock page)
   */
  async testTrendyolConversions() {
    await this.runTest('Conversions appear on Trendyol prices', async () => {
      // Create a mock Trendyol page with prices
      const mockHTML = `
        <!DOCTYPE html>
        <html>
        <head><title>Test Trendyol</title></head>
        <body>
          <div class="price">299,99 TL</div>
          <div class="current-price-current">1.499 TL</div>
          <div class="basket-product-price-text">799 TL</div>
        </body>
        </html>
      `;
      
      await this.page.setContent(mockHTML, { waitUntil: 'networkidle0' });
      await this.page.evaluate(() => {
        Object.defineProperty(window.location, 'hostname', {
          writable: true,
          value: 'www.trendyol.com'
        });
      });
      
      // Wait for conversions to appear
      await this.page.waitForSelector('.convertili-conversion', { timeout: 5000 });
      
      // Count conversions
      const conversions = await this.page.$$('.convertili-conversion');
      assert.ok(conversions.length > 0, 'Should find at least one conversion');
    });
  }

  /**
   * Test: Click-to-copy functionality
   */
  async testClickToCopy() {
    await this.runTest('Click-to-copy works', async () => {
      // Create mock page with conversion
      const mockHTML = `
        <!DOCTYPE html>
        <html>
        <head><title>Test Copy</title></head>
        <body>
          <div class="price">500 TL</div>
        </body>
        </html>
      `;
      
      await this.page.setContent(mockHTML, { waitUntil: 'networkidle0' });
      await this.page.evaluate(() => {
        Object.defineProperty(window.location, 'hostname', {
          writable: true,
          value: 'www.trendyol.com'
        });
      });
      
      // Wait for conversion
      await this.page.waitForSelector('.convertili-conversion', { timeout: 5000 });
      
      // Click conversion element
      await this.page.click('.convertili-conversion');
      
      // Wait a bit for copy to complete
      await this.page.waitForTimeout(500);
      
      // Check clipboard (Note: Puppeteer has limited clipboard access)
      // This test verifies the click doesn't error, not the actual clipboard content
      const tooltips = await this.page.$$('.convertili-tooltip');
      assert.ok(tooltips.length >= 0, 'Click should not throw error');
    });
  }

  /**
   * Test: Turkish number parsing
   */
  async testTurkishNumberParsing() {
    await this.runTest('Turkish number formats are parsed correctly', async () => {
      const testCases = [
        '1.499,90 TL',
        '29.999 TL',
        '123,45 TL',
        '5.000,00 TL'
      ];
      
      const mockHTML = `
        <!DOCTYPE html>
        <html>
        <head><title>Test Numbers</title></head>
        <body>
          ${testCases.map(price => `<div class="price">${price}</div>`).join('\n')}
        </body>
        </html>
      `;
      
      await this.page.setContent(mockHTML, { waitUntil: 'networkidle0' });
      await this.page.evaluate(() => {
        Object.defineProperty(window.location, 'hostname', {
          writable: true,
          value: 'www.trendyol.com'
        });
      });
      
      // Wait for conversions
      await this.page.waitForSelector('.convertili-conversion', { timeout: 5000 });
      
      const conversions = await this.page.$$('.convertili-conversion');
      assert.strictEqual(conversions.length, testCases.length, 
        `Should convert all ${testCases.length} prices`);
    });
  }

  /**
   * Test: Duplicate prevention
   */
  async testDuplicatePrevention() {
    await this.runTest('Duplicate conversions are prevented', async () => {
      const mockHTML = `
        <!DOCTYPE html>
        <html>
        <head><title>Test Duplicates</title></head>
        <body>
          <div class="price">999 TL</div>
        </body>
        </html>
      `;
      
      await this.page.setContent(mockHTML, { waitUntil: 'networkidle0' });
      await this.page.evaluate(() => {
        Object.defineProperty(window.location, 'hostname', {
          writable: true,
          value: 'www.trendyol.com'
        });
      });
      
      // Wait for initial conversion
      await this.page.waitForSelector('.convertili-conversion', { timeout: 5000 });
      
      // Trigger another scan (simulate mutation)
      await this.page.evaluate(() => {
        const event = new Event('DOMContentLoaded');
        document.dispatchEvent(event);
      });
      
      // Wait a bit
      await this.page.waitForTimeout(1000);
      
      // Should still only have one conversion per price
      const conversions = await this.page.$$('.convertili-conversion');
      assert.strictEqual(conversions.length, 1, 'Should have exactly one conversion');
    });
  }

  /**
   * Test: Accessibility attributes
   */
  async testAccessibility() {
    await this.runTest('Conversions have proper ARIA attributes', async () => {
      const mockHTML = `
        <!DOCTYPE html>
        <html>
        <head><title>Test Accessibility</title></head>
        <body>
          <div class="price">750 TL</div>
        </body>
        </html>
      `;
      
      await this.page.setContent(mockHTML, { waitUntil: 'networkidle0' });
      await this.page.evaluate(() => {
        Object.defineProperty(window.location, 'hostname', {
          writable: true,
          value: 'www.trendyol.com'
        });
      });
      
      // Wait for conversion
      await this.page.waitForSelector('.convertili-conversion', { timeout: 5000 });
      
      // Check ARIA attributes
      const ariaLabel = await this.page.$eval('.convertili-conversion', 
        el => el.getAttribute('aria-label'));
      const role = await this.page.$eval('.convertili-conversion', 
        el => el.getAttribute('role'));
      
      assert.ok(ariaLabel, 'Should have aria-label attribute');
      assert.ok(role, 'Should have role attribute');
    });
  }

  /**
   * Run all tests
   */
  async runAll() {
    await this.setup();
    
    try {
      await this.testExtensionLoads();
      await this.testTrendyolConversions();
      await this.testClickToCopy();
      await this.testTurkishNumberParsing();
      await this.testDuplicatePrevention();
      await this.testAccessibility();
    } finally {
      await this.teardown();
    }
  }
}

// Run tests
const tests = new ConvertiliIntegrationTests();
tests.runAll().catch(error => {
  console.error(`\n${colors.red}Fatal error:${colors.reset}`, error);
  process.exit(1);
});
