# Convertili Test Suite

Automated tests for Turkish price parsing and validation logic.

## Running Tests

```bash
npm test
```

## Test Coverage

- ✅ **12 Price Parsing Tests**: Turkish number formats (1.234,50 TL, 49.999 TL, etc.)
- ✅ **11 Skip Logic Tests**: Filter ratings, reviews, unit prices, installments
- ✅ **7 Format Validation Tests**: Validate price format correctness
- ✅ **7 Edge Case Tests**: Empty strings, whitespace, very large numbers

**Total: 37 test assertions** with colored terminal output.

## Test Output

```
Running Convertili Price Parser Tests

Price Parsing Tests:
✓ Parse large price with dots as thousand separators
✓ Parse price with NBSP (non-breaking space)
✓ Parse price with narrow no-break space
✓ Parse price with comma decimal separator
...

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✓ All 37 tests passed!
```

## Adding New Tests

```javascript
test('Your test description', () => {
  assertEquals(normalizeAndParsePrice('123,45 TL'), 123.45);
});
```

Available assertions:
- `assertEquals(actual, expected, message)` - Strict equality
- `assertAlmostEqual(actual, expected, tolerance, message)` - Float comparison

## Notes

- Tests use Node.js built-in `assert` module (no dependencies)
- Functions are duplicated from `dist/content.js` for standalone testing
- Tests run independently of browser environment
- Exit code 0 = all pass, exit code 1 = failures detected
