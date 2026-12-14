import { useState } from 'react';
import { Download, Printer, MessageCircle, Users } from 'lucide-react';
import { CATEGORIES, formatDate, voucherImage } from '../store.js';

const NAVY = '#102a43';

function loadImage(src) {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img, () => null);
}

/** Download the designed voucher with the player's name, code and expiry stamped underneath. */
async function downloadVoucher(v) {
  const art = await loadImage(voucherImage(v.voucherValue));
  const W = 2000, TOP = art ? 940 : 0, STRIP = 230;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: TOP + STRIP });
  const ctx = canvas.getContext('2d');
  const font = (w, s) => `${w} ${s}px "Plus Jakarta Sans", system-ui, sans-serif`;

  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, TOP + STRIP);
  if (art) ctx.drawImage(art, 0, 0, W, TOP);

  const y = TOP + 70;
  ctx.font = font(700, 30);
  ctx.fillStyle = '#64748b';
  ctx.fillText('ISSUED TO', 80, y);
  ctx.fillText('VOUCHER CODE', 820, y);
  ctx.fillText('VALID UNTIL', 1480, y);
  ctx.fillStyle = NAVY;
  ctx.font = font(800, 56);
  ctx.fillText(v.name, 80, y + 80, 700);
  ctx.fillText(v.voucherCode, 820, y + 80);
  ctx.fillText(formatDate(v.expiresAt), 1480, y + 80);
  if (!art) ctx.fillText(`TripToniq ${CATEGORIES[v.voucherCategory]} voucher · ${v.voucherValue}`, 80, y + 150);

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
  const [art, setArt] = useState(true); // falls back to the text header when no image exists for this value
  return (
    <main className="screen flow voucher-screen">
      <h1>CONGRATULATIONS! YOUR VOUCHER IS READY!</h1>

      <article className="voucher-card">
        {art ? (
          <img className="voucher-art" src={voucherImage(v.voucherValue)} alt={`TripToniq gift voucher ${v.voucherValue}`} onError={() => setArt(false)} />
        ) : (
          <div className="voucher-top">
            <img className="voucher-logo" src="/logo.png" alt="TripToniq" />
            <div className="voucher-head">
              <span className="voucher-kicker">GIFT VOUCHER</span>
              <span className="voucher-cat">{CATEGORIES[v.voucherCategory]}</span>
              <span className="voucher-value">{v.voucherValue}</span>
            </div>
          </div>
        )}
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
