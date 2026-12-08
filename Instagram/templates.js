(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.PostTemplates = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getBookPageBgUrl() {
    if (typeof __dirname !== 'undefined' && typeof require === 'function') {
      const path = require('node:path');
      const { pathToFileURL } = require('node:url');
      return pathToFileURL(path.join(__dirname, 'assets', 'book_page_bg.jpg')).href;
    }
    return './assets/book_page_bg.jpg';
  }

  function getQuoteFontSize(quoteText) {
    const len = String(quoteText || '').length;
    if (len <= 65) return 66;
    if (len <= 105) return 58;
    if (len <= 150) return 50;
    return 44;
  }

  function renderHighlightedBookPage(item) {
    const handle = item.handle || '@unvoxia';
    const quoteText = String(item.quote || '').trim();
    const attrText = String(item.attribution || '').trim();
    const fontSize = getQuoteFontSize(quoteText);
    const bgUrl = esc(item.bookBgSrc || getBookPageBgUrl());

    return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1080px; height: 1440px; overflow: hidden; }
  body {
    position: relative;
    background: #dcd4c4;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 150px 108px 180px 124px;
    font-family: 'Georgia', 'Palatino Linotype', 'Book Antiqua', 'Times New Roman', serif;
  }
  .page-photo {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center center;
    z-index: 0;
  }
  .content {
    position: relative;
    z-index: 2;
    max-width: 840px;
    mix-blend-mode: multiply;
  }
  .quote-wrap {
    white-space: pre-line;
    font-size: ${fontSize}px;
    line-height: 1.56;
    font-weight: 400;
    color: #1c1a16;
    letter-spacing: -0.15px;
    text-shadow: 0 0 0.75px rgba(24, 21, 16, 0.42);
  }
  .highlight-ink {
    display: inline;
    background: linear-gradient(
      180deg,
      rgba(233, 219, 32, 0.18) 0%,
      rgba(229, 214, 24, 0.84) 11%,
      rgba(224, 208, 18, 0.90) 85%,
      rgba(233, 219, 32, 0.22) 100%
    );
    padding: 4px 13px 6px 11px;
    border-radius: 7px 5px 8px 4px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    filter: url(#markerEdge);
  }
  .attribution {
    margin-top: 36px;
    font-size: 30px;
    line-height: 1.4;
    color: #24211c;
    font-weight: 400;
    letter-spacing: 0.1px;
    text-shadow: 0 0 0.6px rgba(24, 21, 16, 0.35);
  }
  .handle {
    position: absolute;
    bottom: 52px;
    left: 124px;
    z-index: 2;
    mix-blend-mode: multiply;
    font-family: 'Georgia', serif;
    font-size: 23px;
    letter-spacing: 0.8px;
    color: rgba(35, 31, 25, 0.44);
  }
</style>
</head>
<body>
  <svg width="0" height="0" style="position:absolute">
    <filter id="markerEdge" x="-5%" y="-10%" width="110%" height="120%">
      <feTurbulence type="fractalNoise" baseFrequency="0.06 0.18" numOctaves="2" seed="3" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
  <img class="page-photo" src="${bgUrl}" alt="" />
  <div class="content">
    <div class="quote-wrap"><span class="highlight-ink">${esc(quoteText)}</span></div>
    ${attrText ? `<div class="attribution">${esc(attrText)}</div>` : ''}
  </div>
  ${handle ? `<div class="handle">${esc(handle)}</div>` : ''}
</body>
</html>`;
  }

  function renderHtml(item) {
    return renderHighlightedBookPage(item);
  }

  return {
    STYLES: [
      { id: 'highlighted_book_page', label: 'Highlighted Book Page (Love)' },
    ],
    renderHtml,
  };
});
