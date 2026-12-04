/* ===== Teszt és fogalomtár: rendező játék, fogalomtár, ugrás a fogalom helyére ===== */
(function teszt() {
  const { $, $$, EN } = window.U;
  // elem-készítő: h('div', { class: 'x', html: '…' }, gyerek, …)
  const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const k in attrs) { const v = attrs[k]; if (v == null || v === false) continue; if (k === 'html') e.innerHTML = v; else if (v === true) e.setAttribute(k, ''); else e.setAttribute(k, v); } kids.forEach((c) => { if (c != null) e.append(c); }); return e; };

  /* ---------- rendező játék: javítja vagy rontja az állékonyságot? ---------- */
  const SRT = [
    { k: 'j', t: 'Helyben betonozott talp az előregyártott helyett', e: 'Érdes talp: δ<sub>k</sub> = φ′<sub>cv;k</sub> a ⅔·φ′<sub>cv;k</sub> helyett – az MP2 példában Λ = 1,06 helyett 0,66 (elcsúszás).' },
    { k: 'j', t: 'Szélesebb talp a szögtámfal alatt, több földdel rajta', e: 'Nő a függőleges erő, vele az R<sub>d</sub> = V′<sub>k</sub> · tg δ<sub>k</sub> / 1,1 nyírási ellenállás is (elcsúszás).' },
    { k: 'r', t: 'Utólagos közműárok a talp homlokfala előtt', e: 'Elveszhet a földellenállás: ha ez nem zárható ki, R<sub>p;d</sub> = 0-val kell számolni (elcsúszás).' },
    { k: 'r', t: 'Esetleges teher a támfal háttöltésén', e: 'Megnő a falra ható aktív földnyomás, vele H<sub>d</sub> is; a talpon kedvező hatásként nem számítjuk (elcsúszás).' },
    { k: 'j', t: 'Nagyobb alaptest a reklámtábla alatt', e: 'Nő a stabilizáló kar és az önsúly, csökken az e/B arány (felborulás).' },
    { k: 'j', t: 'A talp eltolása az eredő alá', e: 'Külpontos alaptest: az eredő a talp közepéhez kerül, csökken a külpontosság (felborulás).' },
    { k: 'r', t: 'Szélroham helyett tartós földnyomás billenti az alapot', e: 'Szélrohamnál a talp átmenetileg elemelkedik, majd visszaül; tartós külpontos tehernél az alap fokozatosan megbillenhet (felborulás).' },
    { k: 'j', t: 'A mélygarázs alsó szintjének időszakos elárasztása', e: 'A víz ballasztként leterhel: 2 m víz kb. 8300 kN, így a 0,6 m-es lemezzel Λ = 0,95 (felúszás).' },
    { k: 'j', t: 'Az alaplemez túlnyújtása a falakon túl', e: 'A peremre ülő talaj is leterhel: 1 m-es túlnyújtással 1,28 m helyett 0,67 m-es lemez elég (felúszás).' },
    { k: 'r', t: 'Emelkedő talajvízszint a mélygarázs körül', e: 'A 30×15 m-es garázsnál 1 m-rel magasabb víz +4500 kN, azaz +20 % felhajtóerő (felúszás).' },
    { k: 'r', t: 'Leáll a talajvízleszívás szivattyúja', e: 'A teljes felhajtóerő visszatér – ezért leszívás csak felügyelt rendszerrel fogadható el (felúszás).' },
    { k: 'j', t: 'A ház távolabb kerül a rézsűéltől', e: 'A ház terhe kikerül a mértékadó csúszólap fölül; a rézsű hatása kb. 2–6·B távolságig érződik (általános állékonyság).' },
    { k: 'r', t: 'Tartós esőzés átáztatja a rézsűt', e: 'Nő a pórusvíznyomás (r<sub>u</sub>), csökken a súrlódás a csúszólapon – a vízviszonyok rendszerint mértékadók (általános állékonyság).' },
    { k: 'r', t: 'Megtámasztatlan bevágás a rézsű lábánál', e: 'Elvész a rézsű lábának megtámasztása – Hongkongban 1972-ben egy 13 m mély bevágás után csúszott le a domboldal (általános állékonyság).' },
  ];
  function initSorter() {
    const host = $('#srt'); if (!host) return;
    const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const score = h('span', { class: 'srt-score' });
    const bSol = h('button', { type: 'button', class: 'srt-btn' }, 'Megoldás'), bRe = h('button', { type: 'button', class: 'srt-btn' }, 'Újrakezdés');
    const pool = h('div', { class: 'srt-pool', 'aria-label': 'Besorolásra váró változtatások' });
    const mkBin = (k, t, sub) => h('div', { class: 'srt-bin', role: 'button', tabindex: '0', 'data-k': k }, h('div', { class: 'srt-bin-h', html: `<b>${t}</b><small>${sub}</small>` }), h('div', { class: 'srt-bin-l' }));
    const binJ = mkBin('j', 'Javítja', 'nő a biztonság, csökken Λ'), binR = mkBin('r', 'Rontja', 'nő a kihasználtság, Λ');
    const fb = h('div', { class: 'srt-fb', 'aria-live': 'polite' });
    host.classList.add('srt');
    host.append(h('div', { class: 'srt-bar' }, score, h('span', { class: 'srt-sp' }), bSol, bRe), pool, h('div', { class: 'srt-bins' }, binJ, binR), fb);
    const bins = [binJ, binR];
    let st, sel = null;
    const upd = () => { score.innerHTML = `Besorolva: <b>${st.done}/${SRT.length}</b> · elsőre jó: <b>${st.first}</b>`; };
    const select = (i) => { sel = i; $$('.srt-chip', pool).forEach((c) => c.classList.toggle('sel', +c.dataset.i === i)); bins.forEach((b) => b.classList.toggle('armed', i !== null)); };
    const binAt = (x, y) => bins.find((b) => { const r = b.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; }) || null;
    const place = (i, k, quiet) => {
      const it = SRT[i], c = $(`.srt-chip[data-i="${i}"]`, host); if (!c || c.classList.contains('placed')) return;
      if (it.k === k) {
        if (!st.tried.has(i) && !quiet) st.first++;
        st.done++; c.classList.remove('sel'); c.classList.add('placed');
        $('.srt-bin-l', k === 'j' ? binJ : binR).append(c);
        if (!quiet) { fb.dataset.s = 'ok'; fb.innerHTML = `<b>✓ ${it.t}</b>${it.e}`; }
      } else {
        st.tried.add(i); c.classList.remove('bad'); void c.offsetWidth; c.classList.add('bad');
        fb.dataset.s = 'bad'; fb.innerHTML = `<b>✗ Nem egészen – ${it.t}</b>${it.e}`;
      }
      select(null); upd();
      if (st.done === SRT.length && !quiet) { fb.dataset.s = 'done'; fb.innerHTML = `<b>Kész!</b>Mind a ${SRT.length} változtatást besoroltad, ebből ${st.first} elsőre sikerült.`; }
    };
    const chip = (i) => {
      const c = h('button', { type: 'button', class: 'srt-chip', 'data-i': i, html: SRT[i].t });
      let drag = null;
      c.addEventListener('pointerdown', (e) => { if (c.classList.contains('placed')) return; drag = { x: e.clientX, y: e.clientY, on: false }; try { c.setPointerCapture(e.pointerId); } catch (x) { /* */ } });
      c.addEventListener('pointermove', (e) => {
        if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        if (!drag.on && Math.hypot(dx, dy) > 6) { drag.on = true; c.classList.add('drag'); select(null); }
        if (drag.on) { c.style.transform = `translate(${dx}px, ${dy}px)`; const b = binAt(e.clientX, e.clientY); bins.forEach((x) => x.classList.toggle('hover', x === b)); }
      });
      c.addEventListener('pointerup', (e) => {
        if (!drag) return; const was = drag.on; drag = null; c.classList.remove('drag'); c.style.transform = ''; bins.forEach((x) => x.classList.remove('hover'));
        if (c.classList.contains('placed')) return;
        if (was) { const b = binAt(e.clientX, e.clientY); if (b) place(i, b.dataset.k); } else select(sel === i ? null : i);
      });
      c.addEventListener('pointercancel', () => { drag = null; c.classList.remove('drag'); c.style.transform = ''; });
      c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!c.classList.contains('placed')) select(sel === i ? null : i); } });
      return c;
    };
    bins.forEach((b) => {
      const go = () => { if (sel !== null) place(sel, b.dataset.k); };
      b.addEventListener('click', go);
      b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    const reset = () => {
      st = { first: 0, done: 0, tried: new Set() }; sel = null;
      pool.innerHTML = ''; bins.forEach((b) => { $('.srt-bin-l', b).innerHTML = ''; b.classList.remove('armed'); });
      shuffle(SRT.map((x, i) => i)).forEach((i) => pool.append(chip(i)));
      fb.dataset.s = ''; fb.innerHTML = '<b>Kezdd el!</b>Húzd a kártyákat a megfelelő dobozba – vagy koppints egy kártyára, majd a dobozra.';
      upd();
    };
    bRe.addEventListener('click', reset);
    bSol.addEventListener('click', () => { SRT.forEach((it, i) => place(i, it.k, true)); fb.dataset.s = 'done'; fb.innerHTML = '<b>Megoldás</b>Minden változtatás a helyére került. Az Újrakezdés gombbal újra próbálhatod.'; });
    reset();
  }

  /* ---------- fogalomtár ---------- */
  const TOPICS = [
    { k: 'a', t: 'Alapok', c: 'plum2' },
    { k: '1', t: 'Elcsúszás', c: 'c1' },
    { k: '2', t: 'Felborulás', c: 'c2' },
    { k: '3', t: 'Felúszás', c: 'c3' },
    { k: '4', t: 'Általános állékonyság', c: 'c4' },
    { k: '5', t: 'Módszerek, új EC7', c: 'c5' },
  ];
  const GL = [
    // alapok
    { k: 'a', t: 'Állékonyságvizsgálat', go: 'attekintes', d: 'Annak igazolása, hogy az alaptest kellő biztonsággal nem csúszik el, nem borul fel, nem úszik fel, és a környező talajjal együtt sem csúszik meg – mind a négyet külön kell igazolni.' },
    { k: 'a', t: 'Hatás tervezési értéke – E<sub>d</sub>', go: 'attekintes', d: 'A tönkremenetelt előidéző erő vagy nyomaték a parciális tényezőkkel számított értéke. Az igazolás általános alakja E<sub>d</sub> ≤ R<sub>d</sub>.' },
    { k: 'a', t: 'Ellenállás tervezési értéke – R<sub>d</sub>', go: 'attekintes', d: 'A tönkremenetelnek ellenálló erő vagy nyomaték tervezési értéke: például a talp alatti nyírás, a stabilizáló önsúly vagy a csúszólapon mobilizálható nyírószilárdság.' },
    { k: 'a', t: 'Kihasználtság – Λ', go: 'attekintes', d: 'A hatás és az ellenállás tervezési értékének hányadosa: Λ = E<sub>d</sub> / R<sub>d</sub>. Ha Λ ≤ 1,0, az alaptest az adott határállapotra megfelel.' },
    { k: 'a', t: 'Karakterisztikus érték', go: 'da2-csillag', d: 'A hatás vagy a talajjellemző óvatosan becsült jellemző értéke (k index). A DA-2* módszerben a számítás végig ezzel fut, így a külpontosságot is ebből határozzuk meg.' },
    { k: 'a', t: 'Parciális tényező', go: 'modszerek', d: 'A karakterisztikus értékből a tervezési értéket képző szorzó vagy osztó (γ). Az EC7 külön csoportot ad a hatásokra (A), a talajjellemzőkre (M) és az ellenállásokra (R).' },
    // elcsúszás
    { k: '1', t: 'Elcsúszás', go: 'elcsuszas', d: 'GEO határállapot: a vízszintes erő elmozdítja az alaptestet az alapsíkon. Igazolása H<sub>d</sub> ≤ R<sub>d</sub> + R<sub>p;d</sub>, a DA-2* módszer szerint, γ<sub>R;h</sub> = 1,1-gyel.' },
    { k: '1', t: 'Ferde teher', go: 'elcsuszas', d: 'Az alapsíkra nem merőleges teher, amelynek vízszintes összetevője elcsúsztathatja az alapot: a támfalak és hídfők földnyomása, a keretek talppontjának vízszintes reakciója, a szélteher.' },
    { k: '1', t: 'Aktív földnyomás', go: 'sim-csuszas', d: 'A háttöltés nyomása a megtámasztó szerkezetre, ha az kissé elmozdulhat; a K<sub>a</sub> = tg²(45° − φ′<sub>k</sub>/2) szorzóval számítjuk. Elcsúszásnál a H<sub>d</sub> része.' },
    { k: '1', t: 'Súrlódási szög az alapsíkon – δ<sub>k</sub>', go: 'drenezett', d: 'Az alaptest és a talaj közötti súrlódási szög a φ′<sub>cv;k</sub>-ból: helyben betonozott talpnál δ<sub>k</sub> = φ′<sub>cv;k</sub>, sima, előregyártott talpnál ⅔·φ′<sub>cv;k</sub>.' },
    { k: '1', t: 'Kritikus állapotbeli súrlódási szög – φ′<sub>cv;k</sub>', go: 'drenezett', d: 'A nagy nyírási elmozdulás után, a csúcsállapotot követően mobilizált súrlódási szög. Elcsúszásnál ezzel számolunk, mert ott nagy elmozdulás a jellemző.' },
    { k: '1', t: 'Előregyártott alaptest', go: 'drenezett', d: 'Sima felületű talp: a szemcsék nem akadnak be, ezért csak δ<sub>k</sub> = ⅔·φ′<sub>cv;k</sub> vehető fel. Az MP2 példában így Λ = 0,66 helyett 1,06 adódik.' },
    { k: '1', t: 'Hatékony kohézió – c′', go: 'drenezett', d: 'Drénezett elcsúszásnál általában figyelmen kívül hagyjuk: a kötött talaj és az alaptest közötti tapadás a víztartalomtól és a konzisztenciától erősen függ.' },
    { k: '1', t: 'Drénezett állapot', go: 'drenezett', d: 'Hosszú távú állapot, amelyben a pórusvíznyomás kiegyenlítődött: hatékony feszültségekkel és súrlódással számolunk, R<sub>d</sub> = V′<sub>k</sub> · tg δ<sub>k</sub> / γ<sub>R;h</sub>.' },
    { k: '1', t: 'Drénezetlen állapot', go: 'drenezetlen', d: 'A kötött talaj rövid távú állapota, amikor a pórusvíz még nem tud elszivárogni: R<sub>d</sub> = A<sub>c</sub> · c<sub>u;k</sub> / γ<sub>R;h</sub>, a drénezetlen nyírószilárdságból.' },
    { k: '1', t: '0,4·V<sub>d</sub> korlát', go: 'drenezetlen', d: 'Drénezetlen elcsúszásnál a nyírási ellenállás legfeljebb a függőleges tervezési erő 40 %-a lehet, mert az alap és a talaj közé víz vagy levegő juthat. Az új EC7-ben is megmarad.' },
    { k: '1', t: 'Passzív földellenállás – R<sub>p;d</sub>', go: 'foldellenallas', d: 'A homlokfal előtti talaj ellenállása. Csak jelentős elmozdulásnál mobilizálódik teljesen, ezért általában a fele–kétharmada vehető, γ<sub>R;e</sub> = 1,4-del, vagy – tervezői döntéssel – a nyugalmi földnyomás; ha elveszhet, 0.' },
    { k: '1', t: 'Fogazat', go: 'csuszas-javitas', d: 'A talp alá nyúló borda, amely a csúszólapot lejjebb, a talajba kényszeríti. Szilárd talajban és sima talpnál sokat segít; sekély fogazatnál a biztonság akár romolhat is.' },
    // felborulás
    { k: '2', t: 'Felborulás', go: 'felborulas', d: 'EQU határállapot: a szerkezet merev testként billen ki. Igazolása M<sub>dst;d</sub> ≤ M<sub>stb;d</sub>; talajon a nagy külpontosság a teherbírás vizsgálatában is megjelenik.' },
    { k: '2', t: 'Felborító nyomaték – M<sub>dst;d</sub>', go: 'felborulas', d: 'A destabilizáló hatások nyomatéka a forgáspontra, tervezési értékkel: állandó hatásra γ<sub>G;dst</sub> = 1,1, esetlegesre γ<sub>Q;dst</sub> = 1,5.' },
    { k: '2', t: 'Stabilizáló nyomaték – M<sub>stb;d</sub>', go: 'felborulas', d: 'Az önsúlyból és a földtakarásból adódó, a billenésnek ellenálló nyomaték, γ<sub>G;stb</sub> = 0,9-del csökkentve. Kedvező esetleges teher nem számítható bele.' },
    { k: '2', t: 'Forgáspont', go: 'forgaspont', d: 'A pont, amelyre a nyomatékokat felírjuk: szilárd kőzeten a sarokpont, talajon – mert a sarok alatt a talaj benyomódik – első közelítésben a sarokponttól B/10-re lévő pont.' },
    { k: '2', t: 'Külpontosság – e', go: 'kulpontossag', d: 'A függőleges eredő döféspontjának távolsága az alapsík középpontjától. A DA-2* módszerben a karakterisztikus hatásokból számítjuk, a parciális tényezők nem módosítják.' },
    { k: '2', t: 'Belső mag', go: 'kulpontossag', d: 'Az alapsík középső része: ha az eredő ezen belül halad át, az egész talp nyomott. Téglalapnál e ≤ B/6, kör alaprajznál e ≤ r/4; a korábbi hazai gyakorlat ezt követelte meg.' },
    { k: '2', t: 'B/3 határ', go: 'kulpontossag', d: 'Ha a külpontosság derékszögű alaprajznál a szélesség harmadát, kör alaprajznál a sugár 0,6-szeresét meghaladja, az EC7 külön óvintézkedést ír elő. e = B/3-nál a nyomott hossz B/2.' },
    { k: '2', t: 'Hasznos szélesség – B′', go: 'kulpontossag-abra', d: 'A külpontos tehernél teherbírási szempontból figyelembe vehető szélesség: B′ = B − 2e. Az eredő a hasznos alapfelület középpontjában hat.' },
    { k: '2', t: 'Sarokfeszültség', go: 'kulpontossag-abra', d: 'A talpfeszültség legnagyobb értéke a külpontosság felőli élen. e = B/3-nál az átlagos talpfeszültség négyszerese, és a talp fele már elemelkedik.' },
    // felúszás
    { k: '3', t: 'Felúszás', go: 'feluszas', d: 'UPL határállapot: a kis önsúlyú, nagy térfogatú műtárgyat (tartály, aluljáró, mélygarázs) a víz felhajtóereje felemeli. Igazolása V<sub>dst;d</sub> ≤ G<sub>stb;d</sub> + R<sub>d</sub>.' },
    { k: '3', t: 'Felhajtóerő – V<sub>dst;d</sub>', go: 'feluszas', d: 'Az alaplemezre ható víznyomás eredője: γ<sub>G;dst</sub> · γ<sub>w</sub> · h<sub>w</sub> · A<sub>k</sub>, ahol h<sub>w</sub> a talajvízszint magassága az alaplemez alsó síkja felett, γ<sub>G;dst</sub> = 1,00.' },
    { k: '3', t: 'Globális biztonság felúszásra', go: 'feluszas', d: 'Súrlódás és horgony nélkül többnyire csak γ<sub>G;dst</sub> / γ<sub>G;stb</sub> = 1,0 / 0,9 = 1,11 – ezért a vízszinteket óvatosan kell felvenni.' },
    { k: '3', t: 'Tervezési talajvízszint', go: 'talajvizszint', d: 'Felúszásnál geometriai adat: a karakterisztikus szint biztonsági tartalékkal növelve. A 30×15 m-es példagarázsnál 1 m-rel magasabb víz +4500 kN, azaz +20 % felhajtóerő.' },
    { k: '3', t: 'MÁSZ – mértékadó árvízszint', go: 'talajvizszint', d: 'Az 1 %-os valószínűségű jégmentes árvíz vízhozamából származtatott szint; Budapesten a Vigadó térnél 104,24 mBf. A part menti talajvíz a tartós árvizet követi.' },
    { k: '3', t: 'Oldalfal-súrlódás', go: 'sim-feluszas', d: 'A földnyomásból a falakon ébredő, a felúszás ellen dolgozó súrlódás: σ′<sub>h</sub> = K<sub>0</sub> · σ′<sub>v</sub>, δ = ⅔·φ′, R<sub>d</sub> = T<sub>k</sub> / 1,4. A mélygarázs-példában vele Λ = 1,19, nélküle 1,39.' },
    { k: '3', t: 'Talplemez-túlnyújtás', go: 'feluszas-vedekezes', d: 'Az alaplemez kinyújtása az oldalfalakon túl: a peremre ráülő talaj is leterhel. A példában 1 m-es túlnyújtással 1,28 m helyett 0,67 m-es lemez elég.' },
    { k: '3', t: 'Lehorgonyzás', go: 'feluszas-vedekezes', d: 'A felúszó lemez lekötése cölöppel, réspillérrel, talajhorgonnyal vagy mikrocölöppel. A horgony ellenállásának parciális tényezője γ<sub>a</sub> = 1,4.' },
    { k: '3', t: 'Talajvízszint-leszívás', go: 'feluszas-vedekezes', d: 'A víznyomás csökkentése az építmény környezetében vagy a szerkezet alatt, drénezéssel. Csak felügyelt rendszerrel elfogadható: a szivattyú leállhat, a szűrő eltömődhet.' },
    { k: '3', t: 'Időszakos elárasztás', go: 'feluszas-vedekezes', d: 'Az építmény egy részének – pl. a mélygarázs alsó szintjének – vízzel való feltöltése ballasztként. A példában 2 m víz kb. 8300 kN: a 0,6 m-es lemezzel Λ = 0,95.' },
    // általános állékonyság
    { k: '4', t: 'Általános állékonyság', go: 'altalanos', d: 'Az alap és a környező talajtömeg együttes elcsúszása elleni igazolás (GEO, DA-3): rézsű, munkagödör, támfal, part, alábányászott terület vagy föld alatti szerkezet közelében kell.' },
    { k: '4', t: 'Csúszólap', go: 'csuszolap', d: 'Az a felület, amelyen a csúszó földtömeg elmozdul. Az igazolás körhengeres, rétegzett talajban szükség esetén más alakú csúszólappal történik.' },
    { k: '4', t: 'Lamellás módszer', go: 'csuszolap', d: 'A csúszó tömeget függőleges szeletekre bontó számítás. Az alap terhe hatásként azokra a lamellákra lép be, amelyek felett áll.' },
    { k: '4', t: 'Egyszerűsített Bishop-módszer', go: 'sim-altalanos-2d', d: 'Lamellás módszer körhengeres csúszólapra: a lamellák közötti erőket vízszintesnek tekinti, és a nyomatéki egyensúlyból, iterációval adja a biztonságot. A 2D és a 3D szimulátor is ezzel számol.' },
    { k: '4', t: 'Mértékadó csúszólap', go: 'sim-altalanos-2d', d: 'A legkisebb biztonságú csúszólap, amelyet próbakörök sorával, rácskereséssel keresünk meg. Az ábrán a középpontok színe a próbakör biztonságát jelzi.' },
    { k: '4', t: 'Pórusvíznyomás-arány – r<sub>u</sub>', go: 'sim-altalanos-2d', d: 'A pórusvíznyomás és a fölötte lévő talajoszlop nyomásának aránya – az átázás mértéke. Növekedése csökkenti a súrlódást a csúszólapon.' },
    { k: '4', t: 'Szilárdsági tényező – γ<sub>φ</sub>, γ<sub>c</sub>', go: 'csuszolap', d: 'Az M2 csoport tényezői: tg φ′<sub>d</sub> = tg φ′<sub>k</sub> / γ<sub>φ</sub>, c′<sub>d</sub> = c′<sub>k</sub> / γ<sub>c</sub>. A hazai gyakorlatban – és ebben a tananyagban – γ<sub>φ</sub> = γ<sub>c</sub> = 1,35 és γ<sub>cu</sub> = 1,5; az EN 1997-1 ajánlott értékei (és az új Eurocode 7 MFA-tényezői) γ<sub>φ</sub> = γ<sub>c</sub> = 1,25 és γ<sub>cu</sub> = 1,4.' },
    { k: '4', t: 'Biztonság a mértékadó körön – F<sub>d</sub>', go: 'sim-altalanos-2d', d: 'A csökkentett szilárdsággal számított biztonság a legkedvezőtlenebb csúszólapon; a kihasználtság Λ = 1/F<sub>d</sub>. Ha F<sub>d</sub> < 1, a csúszó tömeg az alappal együtt elmozdul.' },
    // módszerek, új EC7
    { k: '5', t: 'Tervezési módszer – DA', go: 'modszerek', d: 'A hatás- (A), az anyag- (M) és az ellenállás-tényezőcsoportok (R) egy kombinációja: DA-1, DA-2, DA-3. Azt, hogy melyiket alkalmazzuk, a nemzeti melléklet választja ki.' },
    { k: '5', t: 'DA-2*', go: 'da2-csillag', d: 'A1 + M1 + R2: síkalapok teherbírása és elcsúszása. A csillag azt jelenti, hogy a számítás karakterisztikus értékekkel fut, és a tényezőket a végén, a hatások következményére alkalmazzuk.' },
    { k: '5', t: 'DA-3', go: 'modszerek', d: 'A1 / A2 + M2 + R3: rézsűk és az általános állékonyság. Az alap terhe A2-vel (γ<sub>G</sub> = 1,0, γ<sub>Q</sub> = 1,3) lép be, a nyírószilárdságot csökkentjük, R3 = 1,0.' },
    { k: '5', t: 'EQU', go: 'egyensulyi', d: 'A helyzeti állékonyság elvesztése, pl. merev testként való felborulás. Saját tényezőkészlete: γ<sub>G;dst</sub> = 1,1, γ<sub>G;stb</sub> = 0,9, γ<sub>Q;dst</sub> = 1,5.' },
    { k: '5', t: 'HYD', go: 'egyensulyi', d: 'Hidraulikus talajtörés: a felfelé áramló víz megbontja a talajt. Az EQU-hoz és az UPL-hez hasonlóan saját tényezőkkel: γ<sub>G;dst</sub> = 1,35, γ<sub>G;stb</sub> = 0,90.' },
    { k: '5', t: 'Kedvező esetleges hatás', go: 'egyensulyi', d: 'A csak néha jelen lévő, de stabilizáló teher, pl. a garázsban parkoló autók. EQU, UPL és HYD esetén tényezője 0: nem számítjuk a stabilizáló oldalra.' },
    { k: '5', t: 'Igazolási eset – VC1–VC4', go: 'ujec', d: 'Az új Eurocode 7-ben a tervezési módszerek helyére lépnek: VC2 az egyensúly és a felhajtóerő, VC3 a rézsű és az általános állékonyság, VC1 és VC4 az ellenállás-tényezős igazolás.' },
    { k: '5', t: 'MFA és RFA', go: 'ujec', d: 'Az anyagtényezős megközelítés (MFA) a tg φ′ és a c′ értékét csökkenti, az ellenállás-tényezős (RFA) az ellenállást osztja γ<sub>R</sub>-rel: teherbírásra ≈ 1,4, elcsúszásra 1,1.' },
    { k: '5', t: 'Átfordulás', go: 'ujec-sikalap', d: 'Az új EC7-ben a felborulástól (statikus egyensúly, talajtörés nélkül) külön vizsgált, forgással járó teherbírási törés. A külpontosság határa e ≤ B/3, kör alaprajznál 0,59·r.' },
  ];
  function initGloss() {
    const box = $('#gloss'); if (!box) return;
    const norm = (x) => x.replace(/<[^>]+>/g, '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const top = (k) => TOPICS.find((x) => x.k === k);
    const bar = h('div', { class: 'gl-bar' });
    const inp = h('input', { class: 'gl-in', type: 'search', placeholder: 'Keresés a fogalmak között… (pl. külpontosság, felhajtóerő, Bishop)', 'aria-label': 'Keresés a fogalomtárban' });
    const cnt = h('span', { class: 'gl-cnt' });
    bar.append(inp, cnt);
    const chips = h('div', { class: 'gl-chips', role: 'group', 'aria-label': 'Szűrés témára' });
    const dl = h('dl', { class: 'gl-list' });
    let topic = 'all';
    const chip = (k, t, col) => { const b = h('button', { type: 'button', class: k === topic ? 'on' : null, style: col ? `--c:var(--${col})` : null }, t); b.addEventListener('click', () => { topic = k; $$('button', chips).forEach((x) => x.classList.toggle('on', x === b)); render(); }); chips.append(b); };
    chip('all', 'Mind'); TOPICS.forEach((x) => chip(x.k, x.t, x.c));
    // angolul a névelő (the) nem számít a sorrendben
    const items = GL.map((g, i) => ({ g, i, key: norm(g.t).replace(/^the\s+/, '') })).sort((a, b) => a.key.localeCompare(b.key, EN ? 'en' : 'hu')).map(({ g }) => {
      const tp = top(g.k);
      const d = h('div', { class: 'gl-i', style: `--c:var(--${tp.c})` },
        h('span', { class: 'gl-tp' }, tp.t), h('dt', { html: g.t }),
        h('dd', {}, h('p', { html: g.d }), h('a', { href: '#' + g.go }, 'Ugrás a fejezethez →')));
      return { d, k: g.k, s: norm(g.t + ' ' + g.d) };
    });
    const none = h('p', { class: 'gl-none', hidden: true }, 'Nincs találat – próbálj rövidebb szórészletet.');
    items.forEach((x) => dl.append(x.d)); dl.append(none);
    const render = () => {
      const q = norm(inp.value.trim()); let n = 0;
      items.forEach((x) => { const on = (topic === 'all' || x.k === topic) && (!q || x.s.includes(q)); if (x.d.hidden === on) x.d.hidden = !on; if (on) n++; });
      const txt = `${n} / ${GL.length} fogalom`; if (cnt.textContent !== txt) cnt.textContent = txt;
      if (none.hidden !== !!n) none.hidden = !!n;
    };
    inp.addEventListener('input', render);
    render();
    box.append(bar, chips, dl);
  }

  /* ---------- ugrás a fogalom helyére: azonnal, majd 3,3 s-ig utánaigazít (a később felépülő tartalom elmozdíthatja a célt) ---------- */
  let jumpStop = null;
  function jumpTo(id) {
    if (jumpStop) jumpStop();
    const el = id === 'top' ? null : document.getElementById(id); if (id !== 'top' && !el) return false;
    const go = () => { if (el) el.scrollIntoView({ block: 'start', behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' }); };
    const tms = [], EVS = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    const stop = () => { tms.forEach(clearTimeout); EVS.forEach((e) => removeEventListener(e, stop, true)); if (jumpStop === stop) jumpStop = null; };
    jumpStop = stop; go();
    [250, 700, 1400, 2200, 3300].forEach((ms) => tms.push(setTimeout(go, ms))); tms.push(setTimeout(stop, 3400));
    setTimeout(() => EVS.forEach((e) => addEventListener(e, stop, { capture: true, passive: true })), 0);
    try { history.replaceState(null, '', id === 'top' ? location.pathname + location.search : '#' + id); } catch (e) { }
    return true;
  }
  window.U.jumpTo = jumpTo;
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('#gloss a[href^="#"], .gl-back a[href^="#"]'); if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (jumpTo(a.getAttribute('href').slice(1))) e.preventDefault();
  });

  // más oldalról horgonnyal érkezve (pl. /#foldellenallas) a cél a ragadós sávok alá kerüljön akkor is, ha a később felépülő tartalom elmozdítja; frissítéskor a keep-pos dönt
  const arrive = () => {
    const id = decodeURIComponent(location.hash.slice(1)); if (!id || id === 'top' || /^mp-\d/.test(id)) return;
    const el = document.getElementById(id); if (!el || !el.closest('main')) return;
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if ((nav && nav.type === 'reload') || (window.__keepPos && window.__keepPos.restoring)) return;
    jumpTo(id);
  };
  addEventListener('DOMContentLoaded', () => { initSorter(); initGloss(); requestAnimationFrame(arrive); });
})();
