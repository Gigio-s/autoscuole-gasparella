/* ============================================================
   Documenti caricati dai moduli (prenota-visita.html, corsi-cqc.html)
   Richiesta cliente 29/11/2026: limitare il peso dei file.

   - Foto JPG/PNG: ridotte in automatico nel browser prima dell'invio
     (lato lungo max 2000 px, JPG qualita' 0,82). Una foto da telefono
     passa da 4-8 MB a circa 0,3-0,8 MB e resta ben leggibile.
   - Limite: 3 MB per file (vale soprattutto per i PDF, che il browser
     non puo' comprimere). Stesso limite in netlify/functions/upload-url.js.
   ============================================================ */
(function (w) {
  'use strict';

  var MAX_BYTES = 3 * 1024 * 1024;   // 3 MB per file
  var LATO_MAX = 2000;               // px, lato lungo delle foto
  var QUALITA = 0.82;                // qualita' JPG
  var SOGLIA_COMPRIMI = 600 * 1024;  // sotto 600 KB le foto restano come sono

  function mb(n) { return (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB'; }

  function tipo(file) {
    if (file.type) return file.type.toLowerCase();
    var n = (file.name || '').toLowerCase();
    if (/\.pdf$/.test(n)) return 'application/pdf';
    if (/\.png$/.test(n)) return 'image/png';
    if (/\.jpe?g$/.test(n)) return 'image/jpeg';
    return '';
  }

  function caricaImmagine(file) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); ok(img); };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error('immagine non leggibile')); };
      img.src = url;
    });
  }

  // Restituisce il file da inviare: la foto ridotta oppure l'originale
  async function prepara(file) {
    var t = tipo(file);
    if (t !== 'image/jpeg' && t !== 'image/png') return file;
    try {
      var img = await caricaImmagine(file);
      var lato = Math.max(img.naturalWidth, img.naturalHeight);
      if (file.size <= SOGLIA_COMPRIMI && lato <= LATO_MAX) return file;
      var k = Math.min(1, LATO_MAX / lato);
      var cw = Math.round(img.naturalWidth * k), ch = Math.round(img.naturalHeight * k);
      var c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      var ctx = c.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch); // PNG trasparenti su fondo bianco
      ctx.drawImage(img, 0, 0, cw, ch);
      var blob = await new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', QUALITA); });
      if (!blob || blob.size >= file.size) return file;
      var nome = (file.name || 'documento').replace(/\.[^.]+$/, '') + '.jpg';
      return new File([blob], nome, { type: 'image/jpeg', lastModified: Date.now() });
    } catch (e) {
      return file; // se il browser non riesce a ridurla, si prova con l'originale
    }
  }

  function infoEl(inp) {
    var el = inp.parentNode.querySelector('.doc-info');
    if (!el) {
      el = document.createElement('small');
      el.className = 'doc-info';
      el.style.cssText = 'display:block;font-size:.7rem;line-height:1.35;margin-top:.15rem;';
      inp.parentNode.appendChild(el);
    }
    return el;
  }

  function collega(inp) {
    if (inp._docCollegato) return;
    inp._docCollegato = true;
    inp.addEventListener('change', function () {
      var el = infoEl(inp);
      inp._docPronto = null;
      el.textContent = ''; el.style.color = '';
      var file = inp.files && inp.files[0];
      if (!file) { inp._docPromise = null; return; }
      el.textContent = 'Preparo il file...'; el.style.color = '#777';
      inp._docPromise = prepara(file).then(function (pronto) {
        if (inp.files[0] !== file) return; // nel frattempo e' stato scelto un altro file
        if (pronto.size > MAX_BYTES) {
          inp._docPronto = null;
          inp.value = '';
          el.style.color = '#c0392b';
          el.textContent = 'File troppo pesante (' + mb(pronto.size) + '): massimo 3 MB. Carica una foto del documento oppure un PDF piu\' leggero.';
          return;
        }
        inp._docPronto = pronto;
        el.style.color = '#1e7e34';
        el.textContent = pronto !== file
          ? 'Foto ridotta: ' + mb(file.size) + ' → ' + mb(pronto.size) + ' ✓'
          : 'File ok (' + mb(pronto.size) + ') ✓';
      });
    });
  }

  function collegaTutti() {
    Array.prototype.forEach.call(document.querySelectorAll('.cq-uploads input[type=file]'), collega);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', collegaTutti);
  else collegaTutti();

  w.DocUpload = {
    MAX_BYTES: MAX_BYTES,
    // da chiamare all'invio del modulo: aspetta le foto ancora in lavorazione
    pronti: async function () {
      var inps = document.querySelectorAll('.cq-uploads input[type=file]');
      for (var i = 0; i < inps.length; i++) { if (inps[i]._docPromise) await inps[i]._docPromise; }
    },
    // file da inviare per un campo (ridotto se era una foto)
    file: function (inp) { return inp._docPronto || (inp.files && inp.files[0]) || null; },
    mb: mb
  };
})(window);
