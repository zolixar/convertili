/**
 * Pages of a made-up shop for the Chrome Web Store screenshots. Drawn from
 * scratch so the listing uses no real shop's branding or product photos.
 */

const ART = {
  kettle: '<path d="M62 78h76l12 82H50z" fill="#e2574c"/><path d="M70 62h60v16H70z" fill="#b93d34"/><circle cx="100" cy="54" r="8" fill="#3b3f46"/><path d="M142 88c30-4 34 48 6 54" fill="none" stroke="#3b3f46" stroke-width="10" stroke-linecap="round"/><path d="M60 92 38 78" stroke="#b93d34" stroke-width="12" stroke-linecap="round"/>',
  headphones: '<path d="M50 118v-12a50 50 0 0 1 100 0v12" fill="none" stroke="#33415c" stroke-width="12" stroke-linecap="round"/><rect x="38" y="108" width="28" height="50" rx="13" fill="#5c7cfa"/><rect x="134" y="108" width="28" height="50" rx="13" fill="#5c7cfa"/>',
  lamp: '<path d="M72 48h56l22 52H50z" fill="#f2b134"/><path d="M100 100v52" stroke="#5b4b3a" stroke-width="8"/><rect x="68" y="150" width="64" height="10" rx="5" fill="#5b4b3a"/>',
  backpack: '<path d="M80 56a20 20 0 0 1 40 0" fill="none" stroke="#1f5c4d" stroke-width="8"/><rect x="54" y="56" width="92" height="106" rx="26" fill="#2f8f76"/><rect x="68" y="108" width="64" height="40" rx="10" fill="#1f5c4d"/><path d="M68 90h64" stroke="#1f5c4d" stroke-width="6" stroke-linecap="round"/>',
  watch: '<rect x="82" y="32" width="36" height="136" rx="10" fill="#8d99ae"/><circle cx="100" cy="100" r="38" fill="#2b2d42"/><circle cx="100" cy="100" r="29" fill="#f8f9fa"/><path d="M100 82v18l13 8" fill="none" stroke="#2b2d42" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  mug: '<rect x="54" y="66" width="76" height="86" rx="12" fill="#7b5ea7"/><path d="M130 84c32-4 32 46 0 44" fill="none" stroke="#7b5ea7" stroke-width="11"/><path d="M80 50c-8-10 8-14 0-24m24 24c-8-10 8-14 0-24" fill="none" stroke="#c9bfdc" stroke-width="5" stroke-linecap="round"/>',
  camera: '<rect x="42" y="70" width="116" height="80" rx="14" fill="#343a40"/><path d="M78 70l8-16h28l8 16z" fill="#495057"/><circle cx="100" cy="110" r="27" fill="#adb5bd"/><circle cx="100" cy="110" r="17" fill="#1c7ed6"/><circle cx="142" cy="84" r="5" fill="#ffd43b"/>',
  plant: '<path d="M70 116h60l-8 48H78z" fill="#d9825b"/><path d="M100 116c-4-34-34-36-42-62 32 0 46 24 42 62zm0 0c4-40 30-46 40-74-34 2-46 34-40 74z" fill="#4c9a5b"/>',
};

const PRODUCTS = [
  ['kettle', '#fdeceb', 'Retro su ısıtıcı, 1,7 L', '1.299,90'],
  ['headphones', '#e9eefc', 'Kablosuz kulaklık', '3.499,00'],
  ['lamp', '#fdf3dc', 'Masa lambası', '849,00'],
  ['backpack', '#e2f3ee', 'Su geçirmez sırt çantası', '1.750,00'],
  ['watch', '#eceef2', 'Klasik kol saati', '4.999,90'],
  ['mug', '#f0ebf7', 'El yapımı seramik kupa', '329,90'],
  ['camera', '#e8eaed', 'Kompakt fotoğraf makinesi', '18.499,00'],
  ['plant', '#e8f4e8', 'Saksıda salon bitkisi', '599,00'],
];

const art = (name, background) =>
  `<div class="art" style="background:${background}"><svg viewBox="0 0 200 200" aria-hidden="true">${ART[name]}</svg></div>`;

/** @param {string} body */
const page = (body) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Örnek Mağaza</title><style>
*{box-sizing:border-box;margin:0}
body{font:15px/1.5 -apple-system,"Segoe UI",Roboto,sans-serif;color:#1d2129;background:#fff}
header{display:flex;align-items:center;gap:32px;height:68px;padding:0 48px;border-bottom:1px solid #e8eaed}
header b{font-size:20px;letter-spacing:-.02em}header span{color:#5f6672}
header i{flex:1;height:38px;padding:8px 16px;border-radius:19px;background:#f3f4f6;color:#7a808c;font-style:normal;font-size:14px}
main{padding:26px 48px}h1{font-size:24px;letter-spacing:-.02em}
.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:22px;margin-top:18px}
.product-card{border:1px solid #e8eaed;border-radius:12px;overflow:hidden}
.product-card .art{height:218px}.product-card .info{padding:12px 14px 14px}
.art{display:grid;place-items:center}.art svg{height:84%}
.name{color:#4b515c;font-size:14px}.price{font-size:18px;font-weight:700}
.detail{display:grid;grid-template-columns:560px 1fr;gap:56px;margin-bottom:30px}
.detail .art{height:400px;border-radius:16px}.detail h1{margin:10px 0 6px;font-size:32px}
.detail .price{display:inline-block;margin-top:20px;font-size:36px}
.detail ul{margin:24px 0;padding-left:20px;color:#4b515c}.detail li{margin:8px 0}
.buy{display:inline-block;padding:14px 44px;border-radius:10px;background:#1d2129;color:#fff;font-weight:600}
article{max-width:900px;margin:0 auto;padding-top:18px;font-size:23px;line-height:1.7}
article h1{font-size:42px;line-height:1.25;margin:6px 0 20px}article p{margin-bottom:22px}article small{color:#7a808c}
</style></head><body>${body}</body></html>`;

const header = '<header><b>Örnek Mağaza</b><i>Ürün, kategori veya marka ara</i><span>Hesabım</span><span>Sepetim</span></header>';

const grid = (products) => `<div class="grid">${products.map(([name, background, title, price]) =>
  `<div class="product-card">${art(name, background)}<div class="info"><div class="name">${title}</div>
    <span class="price">${price} TL</span></div></div>`).join('')}</div>`;

export function gridPage() {
  return page(`${header}<main><h1>Haftanın öne çıkanları</h1>${grid(PRODUCTS)}</main>`);
}

export function productPage() {
  return page(`${header}<main><div class="detail">${art('headphones', '#e9eefc')}<div>
    <h1>Kablosuz kulaklık</h1><div class="name">Aktif gürültü engelleme, mavi</div>
    <div><span class="price">3.499,00 TL</span></div>
    <ul><li>Tek şarjla uzun kullanım</li><li>Katlanabilir, hafif tasarım</li><li>Taşıma kılıfı kutuda</li></ul>
    <span class="buy">Sepete ekle</span></div></div><h1>Benzer ürünler</h1>${grid(PRODUCTS.slice(4))}</main>`);
}

export function articlePage() {
  return page(`<main><article><small>Gezi notları</small><h1>İstanbul’da bir hafta sonu ne kadar tutar?</h1>
    <p>Cuma akşamı vapurla karşıya geçip küçük bir pansiyona yerleştik. İki kişilik oda, kahvaltı dahil geceliği
    <span id="amount">2.450,00 TL</span> tuttu ve manzara buna fazlasıyla değdi.</p>
    <p>Cumartesi günü çarşıları gezdik, sahilde balık ekmek yedik ve akşamüstü kuleye çıktık. Toplu taşıma kartı hem ucuz hem de çok pratik.</p>
    <p>Pazar sabahı uzun bir yürüyüşün ardından eve dönmeden önce son bir çay içtik.</p></article></main>`);
}

/**
 * The promo tile: a white slab under the sky, in the light values of
 * src/styles/tokens.css, with a conversion chip drawn large.
 *
 * @param {string} logo data URL
 * @param {string} chip the conversion for the sample price
 */
export function promoPage(logo, chip) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}body{width:440px;height:280px;padding:22px 24px 30px;background:linear-gradient(180deg,#d2e5ff,#fff9ee);color:#1f2025;
font-family:-apple-system,BlinkMacSystemFont,Inter,Arial,sans-serif;-webkit-font-smoothing:antialiased}
main{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:24px;background:linear-gradient(180deg,#fff 55%,#f7f9fc);
box-shadow:inset 0 -4px 0 #dbe3ee,0 2px 4px #1f20251a,0 20px 28px -14px #1f202566}
img{width:76px;height:76px}h1{margin-top:12px;font-size:34px;font-weight:600;letter-spacing:-.03em;line-height:1.1}
p{margin-top:16px;font-size:19px;font-weight:600}p span{margin-left:8px;padding:4px 12px;border-radius:99px;background:linear-gradient(180deg,#fff,#e8eef7);box-shadow:inset 0 -1.5px 0 #cbd5e5,0 0 0 .5px #1f202526,0 6px 10px -5px #1f20254d}
</style></head><body><main><img src="${logo}" alt=""><h1>Convertili</h1><p>3.499 TL <span>${chip}</span></p></main></body></html>`;
}

/**
 * The popup over the page it was opened on, as Chrome shows it.
 *
 * @param {string} background data URL
 * @param {string} popup data URL
 */
export function popupPage(background, popup) {
  return `<!doctype html><html><head><style>*{margin:0}body{width:1280px;height:800px;overflow:hidden;background:url(${background})}
img{position:absolute;top:10px;right:36px;border-radius:12px;box-shadow:0 0 0 1px #0003,0 18px 50px #0006}</style></head>
<body><img src="${popup}" alt=""></body></html>`;
}
