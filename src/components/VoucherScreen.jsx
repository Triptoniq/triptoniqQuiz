import { Download, Printer, MessageCircle, Users } from 'lucide-react';
import { CATEGORIES, formatDate } from '../store.js';

const GOLD = '#ad8b5e';
const NAVY = '#102a43';

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y);
        line = word;
        y += lineHeight;
      } else line = test;
    }
    ctx.fillText(line, x, y);
    y += lineHeight;
  }
}

/** Draw the voucher onto a canvas and download it as a PNG — no extra library needed. */
async function downloadVoucher(v) {
  const W = 1400, H = 940;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d');
  const font = (w, s) => `${w} ${s}px "Plus Jakarta Sans", system-ui, sans-serif`;

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 6;
  ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.fillStyle = GOLD;
  ctx.fillRect(24, 24, 18, H - 48);

  const logo = new Image();
  logo.src = '/logo.png';
  await logo.decode().catch(() => {});
  if (logo.naturalWidth) ctx.drawImage(logo, 90, 70, 260, (260 * logo.naturalHeight) / logo.naturalWidth);

  ctx.textAlign = 'right';
  ctx.fillStyle = GOLD;
  ctx.font = font(700, 30);
  ctx.fillText('GIFT VOUCHER', W - 90, 110);
  ctx.fillStyle = NAVY;
  ctx.font = font(800, 40);
  ctx.fillText(CATEGORIES[v.voucherCategory].toUpperCase(), W - 90, 165);
  ctx.font = font(800, 96);
  ctx.fillText(v.voucherValue, W - 90, 280);

  ctx.textAlign = 'left';
  ctx.font = font(600, 28);
  ctx.fillStyle = '#64748b';
  ctx.fillText('ISSUED TO', 90, 390);
  ctx.fillText('VOUCHER CODE', 90, 500);
  ctx.fillText('VALID UNTIL', 760, 500);
  ctx.fillStyle = NAVY;
  ctx.font = font(800, 44);
  ctx.fillText(v.name, 90, 440);
  ctx.fillText(formatDate(v.expiresAt), 760, 555);

  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 4;
  ctx.strokeRect(90, 515, 600, 70);
  ctx.setLineDash([]);
  ctx.font = font(800, 46);
  ctx.fillText(v.voucherCode, 112, 567);

  ctx.font = font(400, 22);
  ctx.fillStyle = '#475569';
  wrapText(ctx, `Terms & Conditions:\n${v.voucherTerms}`, 90, 650, W - 180, 32);

  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = `TripToniq-Voucher-${v.voucherCode}.png`;
  a.click();
}

function whatsappLink(v, countryCode) {
  let number = v.mobile.replace(/\D/g, '');
  if (number.length === 10) number = countryCode + number;
  const text =
    `Hi ${v.name}! 🎉 Your TripToniq ${CATEGORIES[v.voucherCategory]} voucher is ready.\n` +
    `Code: ${v.voucherCode}\nValue: ${v.voucherValue}\nValid until: ${formatDate(v.expiresAt)}\n` +
    `T&C: ${v.voucherTerms}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

export default function VoucherScreen({ voucher: v, onNextPlayer }) {
  return (
    <main className="screen flow voucher-screen">
      <h1>CONGRATULATIONS! YOUR VOUCHER IS READY!</h1>

      <article className="voucher-card">
        <div className="voucher-top">
          <img className="voucher-logo" src="/logo.png" alt="TripToniq" />
          <div className="voucher-head">
            <span className="voucher-kicker">GIFT VOUCHER</span>
            <span className="voucher-cat">{CATEGORIES[v.voucherCategory]}</span>
            <span className="voucher-value">{v.voucherValue}</span>
          </div>
        </div>
        <dl className="voucher-details">
          <div><dt>Issued to</dt><dd>{v.name}</dd></div>
          <div><dt>Travel preference</dt><dd>{v.voucherCategory === 'domestic' ? 'Domestic' : 'International'}</dd></div>
          <div><dt>Voucher code</dt><dd className="voucher-code">{v.voucherCode}</dd></div>
          <div><dt>Valid until</dt><dd>{formatDate(v.expiresAt)}</dd></div>
        </dl>
        <p className="voucher-terms"><b>Terms &amp; Conditions:</b>{'\n'}{v.voucherTerms}</p>
      </article>

      <div className="voucher-actions">
        <button className="btn btn-ghost" onClick={() => downloadVoucher(v)}><Download /> Download Voucher</button>
        <button className="btn btn-ghost" onClick={() => window.print()}><Printer /> Print Voucher</button>
        {v.whatsappEnabled && (
          <a className="btn btn-ghost" href={whatsappLink(v, v.whatsappCountryCode)} target="_blank" rel="noreferrer">
            <MessageCircle /> Send via WhatsApp
          </a>
        )}
      </div>
      <button className="btn btn-primary btn-huge" onClick={onNextPlayer}><Users /> NEXT PLAYER</button>
    </main>
  );
}
