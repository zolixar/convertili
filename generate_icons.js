const fs = require('fs');
const path = require('path');

// Simple PNG generator for icons
// This creates a basic PNG with Turkish Lira symbol
function createPNGIcon(size) {
  // PNG header and basic structure for a simple icon
  // This is a minimal PNG with a blue background and ₺ symbol
  const canvas = `
    <svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect width="${size}" height="${size}" fill="#4A90E2" rx="${size/8}"/>
      <text x="50%" y="50%" text-anchor="middle" dy="0.35em" 
            fill="white" font-family="Arial, sans-serif" 
            font-size="${size * 0.6}" font-weight="bold">₺</text>
    </svg>
  `;
  
  return canvas;
}

// Generate PNG icons
const sizes = [16, 32, 48, 128];
const iconsDir = path.join(__dirname, 'dist', 'icons');

sizes.forEach(size => {
  const svgContent = createPNGIcon(size);
  fs.writeFileSync(path.join(iconsDir, `icon${size}.svg`), svgContent);
  console.log(`Generated icon${size}.svg`);
});

console.log('Icons generated successfully!');
