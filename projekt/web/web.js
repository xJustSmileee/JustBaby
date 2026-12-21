/* ---------- Web-App fürs iPhone (nur in docs/index.html) ---------- */
const alsApp = navigator.standalone === true || matchMedia('(display-mode:standalone)').matches;
const istIPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);
// Safari und die App auf dem Home-Bildschirm haben getrennte Speicher. Deshalb kommt die Anleitung vor dem ersten Eintrag.
if (istIPhone && !alsApp && !D.baby) {
  const teilen = '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-6px" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 10H5v11h14V10h-2"/></svg>';
  const s = document.createElement('div');
  s.id = 'einrichten';
  s.innerHTML = `<div><img src="symbol-180.png" width="84" height="84" alt=""><h1>JustBaby auf deinen Home-Bildschirm</h1>
  <ol><li>Tippe unten in <b>Safari</b> auf <b>Teilen</b> ${teilen}<br><span class="sub">Nicht da? Tippe erst auf die drei Punkte ⋯</span></li><li>Tippe auf <b>Zum Home-Bildschirm</b><br><span class="sub">Dafür etwas nach unten wischen</span></li><li>Tippe auf <b>Hinzufügen</b></li><li>Öffne ab jetzt immer das neue Symbol <b>JustBaby</b></li></ol>
  <p class="hin">Trag dein Baby erst dort ein. Einträge aus Safari erscheinen nicht in der App.</p><button class="big zw">Nur im Browser ansehen</button></div>`;
  s.querySelector('button').onclick = () => s.remove();
  document.body.append(s);
}
if (alsApp && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ('serviceWorker' in navigator) {
  let neu = false;
  const da = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { neu = da; });
  navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(r => document.addEventListener('visibilitychange', () => {
    if (!document.hidden) { zeigen0(); r.update().catch(() => {}); }
    else if (neu && !B) location.reload(); // neue Version übernehmen, wenn niemand hinschaut
  })).catch(() => {});
}
function zeigen0() { if (!B) zeigen(); }
