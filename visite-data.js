/* ============================================================
   Date delle visite mediche (rinnovo patente)
   Usato da prenota-visita.html (sito) e da gestionale-sito.html.

   - VISITE_SEDI: calendario fisso settimanale di ogni sede
   - Dal gestionale si possono togliere date, aggiungerne di nuove
     o spostarle (cambio giorno/orario). Le modifiche sono salvate
     nella tabella corsi_stato (funzione corsi-stato) con chiavi:
        VISITA_NO|<sede>|<AAAA-MM-GG>|<HH:MM>  -> data fissa tolta
        VISITA_SI|<sede>|<AAAA-MM-GG>|<HH:MM>  -> data aggiunta
   ============================================================ */
(function (w) {
  'use strict';

  // dow: 0=Dom ... 6=Sab
  var VISITE_SEDI = [
    { nome:'Sossano',          giorni:[{dow:3, ora:'18:00'},{dow:5, ora:'18:00'}] },
    { nome:'Costabissara',     giorni:[{dow:3, ora:'17:00'}] },
    { nome:'Caldogno',         giorni:[{dow:3, ora:'16:30'}] },
    { nome:'Isola Vicentina',  giorni:[{dow:4, ora:'18:00'}] },
    { nome:'Barbarano Mossano',giorni:[{dow:5, ora:'15:30'}] },
    { nome:'Montegalda',       giorni:[{dow:5, ora:'15:00'},{dow:6, ora:'08:30'}] },
    { nome:'Marano Vicentino', giorni:[{dow:4, ora:'15:00', quindicinale:true, anchor:'2026-10-01'}] },
    // Villaverla: per ora nessun giorno fisso, solo date aggiunte dal gestionale (fisso da gennaio 2027)
    { nome:'Villaverla',       giorni:[] }
  ];

  var PRE_NO = 'VISITA_NO|', PRE_SI = 'VISITA_SI|';

  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function iso(d){ return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function fromIso(s){ var p = s.split('-'); return new Date(parseInt(p[0],10), parseInt(p[1],10)-1, parseInt(p[2],10)); }
  function chiave(pre, sede, isoData, ora){ return pre + sede + '|' + isoData + '|' + ora; }

  // Periodo visibile: mese in corso + i 6 successivi, cosi' ci sono sempre almeno
  // 6 mesi pieni di date (richiesta cliente 15/12/2026; es. a dicembre: fino a fine giugno).
  // Si aggiorna da solo ogni mese.
  var MESI_VISIBILI = 7;
  function fineFinestra(){
    var oggi = new Date();
    return new Date(oggi.getFullYear(), oggi.getMonth() + MESI_VISIBILI, 0); // ultimo giorno dell'ultimo mese
  }

  // Festivi: le date del calendario fisso che cadono in questi giorni non vengono
  // proposte (le date aggiunte a mano dal gestionale restano, anche se festive).
  var FESTIVI_FISSI = ['01-01','01-06','04-25','05-01','06-02','08-15','11-01','12-08','12-25','12-26'];
  function pasqua(anno){ // algoritmo di Gauss/Meeus: domenica di Pasqua
    var a = anno % 19, b = Math.floor(anno / 100), c = anno % 100, d = Math.floor(b / 4), e = b % 4;
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mese = Math.floor((h + l - 7 * m + 114) / 31), giorno = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(anno, mese - 1, giorno);
  }
  function festivo(d){
    if (FESTIVI_FISSI.indexOf(pad(d.getMonth() + 1) + '-' + pad(d.getDate())) !== -1) return true;
    var p = pasqua(d.getFullYear());
    var pasquetta = new Date(p.getFullYear(), p.getMonth(), p.getDate() + 1);
    return iso(d) === iso(p) || iso(d) === iso(pasquetta);
  }

  // Date fisse del calendario settimanale, da oggi in avanti, fino a "fine"
  function dateFisse(sede, fine){
    var oggi = new Date(); oggi.setHours(0,0,0,0);
    var out = [];
    sede.giorni.forEach(function (g) {
      var step = g.quindicinale ? 14 : 7;
      var d;
      if (g.anchor) {
        d = fromIso(g.anchor);
        while (d < oggi) { d.setDate(d.getDate() + step); }
      } else {
        d = new Date(oggi);
        var diff = (g.dow - d.getDay() + 7) % 7;
        // diff 0 = oggi: la visita di oggi resta prenotabile fino all'orario della visita (richiesta 16/12/2026)
        d.setDate(d.getDate() + diff);
      }
      for (var dd = new Date(d); dd <= fine; dd.setDate(dd.getDate() + step)) {
        if (festivo(dd)) continue; // niente visite nei giorni festivi
        out.push({ when: new Date(dd), iso: iso(dd), ora: g.ora, tipo: 'fissa' });
      }
    });
    return out;
  }

  // Date aggiunte dal gestionale per una sede (da oggi in avanti, fino a "fine")
  function dateAggiunte(sede, stati, fine){
    var oggi = new Date(); oggi.setHours(0,0,0,0);
    var pre = PRE_SI + sede.nome + '|';
    var out = [];
    Object.keys(stati || {}).forEach(function (k) {
      if (stati[k] !== true || k.indexOf(pre) !== 0) return;
      var parti = k.slice(pre.length).split('|'); // [iso, ora]
      if (parti.length !== 2 || !/^\d{4}-\d{2}-\d{2}$/.test(parti[0])) return;
      var d = fromIso(parti[0]);
      if (d < oggi || d > fine) return;
      out.push({ when: d, iso: parti[0], ora: parti[1], tipo: 'aggiunta' });
    });
    return out;
  }

  // Elenco completo per una sede nel periodo visibile, ordinato. Ogni voce ha "tolta" true/false.
  function elencoDate(sede, stati){
    stati = stati || {};
    var fine = fineFinestra();
    var fisse = dateFisse(sede, fine).map(function (x) {
      x.tolta = stati[chiave(PRE_NO, sede.nome, x.iso, x.ora)] === true;
      return x;
    });
    var tutte = fisse.concat(dateAggiunte(sede, stati, fine).map(function (x) { x.tolta = false; return x; }));
    tutte.sort(function (a, b) { return (a.iso + a.ora) < (b.iso + b.ora) ? -1 : 1; });
    return tutte;
  }

  w.VISITE = {
    SEDI: VISITE_SEDI,
    PRE_NO: PRE_NO,
    PRE_SI: PRE_SI,
    chiave: chiave,
    iso: iso,
    fromIso: fromIso,
    fineFinestra: fineFinestra,
    festivo: festivo,
    elencoDate: elencoDate
  };
})(window);
