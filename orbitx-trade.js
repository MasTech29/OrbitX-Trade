// === FIREBASE ORBITX-LAB ===
const firebaseConfig = {
  apiKey: "AIzaSyByJ36U75RFit3BePrCvumjlaz0vEeGv7U",
  authDomain: "orbitx-lab.firebaseapp.com",
  projectId: "orbitx-lab",
  storageBucket: "orbitx-lab.firebasestorage.app",
  messagingSenderId: "910694452614",
  appId: "1:910694452614:web:40468dc06ad4691e56b007",
  measurementId: "G-4XXF2JY0QR"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
let currentUser = null;

let saldo = 150000000;
let harga = 1.43839;
let candles = [];
let waktuTrade = 60;
let investasi = 15000;
let tradeAktif = null;
let countdownInt = null;
let pairNow = 'ORBIT/USD';
let pairPrices = {'ORBIT/USD':1.43839,'BTC/USD':97000,'EUR/USD':1.0850,'XAU/USD':2650,'BBCA':10150,'BBRI':4250,'BMRI':6100,'TLKM':2850,'ASII':5050,'ANTM':1725,'GOTO':68};
let totalTrade = 0;
let winTrade = 0;

function formatHarga(h){
  if(pairNow==='BTC/USD') return h.toLocaleString('en-US',{maximumFractionDigits:0});
  if(pairNow==='XAU/USD') return h.toLocaleString('en-US',{maximumFractionDigits:2, minimumFractionDigits:2});
  if(['BBCA','BBRI','BMRI','TLKM','ASII','ANTM','GOTO'].includes(pairNow)) return 'Rp ' + Math.round(h).toLocaleString('id-ID');
  return h.toLocaleString('en-US',{maximumFractionDigits:5, minimumFractionDigits:5});
}
function buatCandleAwal(){
  candles = [];
  let h = harga;
  for(let i=0;i<40;i++){
    let o = h;
    let c = o * (1 + (Math.random()-0.48)*0.001);
    let high = Math.max(o,c) * (1 + Math.random()*0.0003);
    let low = Math.min(o,c) * (1 - Math.random()*0.0003);
    candles.push({open:o, close:c, high, low});
    h = c;
  }
  harga = h;
}
buatCandleAwal();
harga = pairPrices[pairNow];
buatCandleAwal();

const canvas = document.getElementById('chart');
const ctx = canvas.getContext('2d');
function resize(){ canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; draw(); }
window.addEventListener('resize', resize);

function draw(){
  let W = canvas.width, H = canvas.height;
  ctx.clearRect(0,0,W,H);
  let rightW = 78;
  let bottomH = 22;
  let CW = W - rightW;
  let CH = H - bottomH;
  ctx.strokeStyle = '#2a1a4a';
  for(let x=0;x<CW;x+=60){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,CH); ctx.stroke(); }
  for(let y=0;y<CH;y+=40){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(CW,y); ctx.stroke(); }
  let all = candles.flatMap(c=>[c.high,c.low]);
  let max = Math.max(...all), min = Math.min(...all);
  let pad = (max-min)*0.2 || 0.001; max+=pad; min-=pad;
  let cw = CW / candles.length;
  candles.forEach((c,i)=>{
    let x = i*cw + cw/2;
    let yH = CH - ((c.high-min)/(max-min))*CH;
    let yL = CH - ((c.low-min)/(max-min))*CH;
    let yO = CH - ((c.open-min)/(max-min))*CH;
    let yC = CH - ((c.close-min)/(max-min))*CH;
    let isUp = c.close >= c.open;
    ctx.strokeStyle = isUp ? '#00e5ff' : '#ff4d8d';
    ctx.fillStyle = isUp ? '#00e5ff' : '#ff4d8d';
    ctx.beginPath(); ctx.moveTo(x,yH); ctx.lineTo(x,yL); ctx.stroke();
    let top = Math.min(yO,yC), h = Math.max(4, Math.abs(yC-yO));
    ctx.fillRect(x-cw*0.35, top, cw*0.7, h);
  });
  let yNow = CH - ((harga-min)/(max-min))*CH;
  ctx.setLineDash([6,4]); ctx.strokeStyle='#fff';
  ctx.beginPath(); ctx.moveTo(0,yNow); ctx.lineTo(CW,yNow); ctx.stroke(); ctx.setLineDash([]);
  if(tradeAktif){
    let yOpen = CH - ((tradeAktif.openPrice-min)/(max-min))*CH;
    ctx.strokeStyle = tradeAktif.dir==='LONG' ? '#00e5ff' : '#ff4d8d';
    ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(0,yOpen); ctx.lineTo(CW,yOpen); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.fillStyle = '#0b0014'; ctx.fillRect(CW, 0, rightW, CH);
  ctx.font = '11px Arial'; ctx.textAlign = 'left';
  let isSaham = ['BBCA','BBRI','BMRI','TLKM','ASII','ANTM','GOTO'].includes(pairNow);
  for(let i=0;i<=5;i++){
    let price = max - (max-min) * i / 5;
    let y = (CH / 5) * i;
    ctx.fillStyle = '#a78bfa';
    let label = pairNow==='BTC/USD' ? Math.round(price).toLocaleString('en-US') : isSaham ? Math.round(price).toLocaleString('id-ID') : price.toFixed(5);
    ctx.fillText(label, CW+6, y+4);
    ctx.strokeStyle = '#2a1a4a'; ctx.beginPath(); ctx.moveTo(CW,y); ctx.lineTo(W,y); ctx.stroke();
  }
  ctx.fillStyle = '#7c00ff'; ctx.fillRect(CW, yNow-11, rightW, 22);
  ctx.fillStyle = 'white'; ctx.font = 'bold 11px Arial';
  let nowLabel = isSaham ? Math.round(harga).toLocaleString('id-ID') : (pairNow==='BTC/USD' ? Math.round(harga).toLocaleString('en-US') : harga.toFixed(5));
  ctx.fillText(nowLabel, CW+6, yNow+4);
  ctx.fillStyle = '#0b0014'; ctx.fillRect(0, CH, W, bottomH);
  ctx.fillStyle = '#a78bfa'; ctx.font = '11px Arial'; ctx.textAlign = 'center';
  let now = new Date();
  for(let i=0;i<candles.length;i+=5){
    let x = i*cw + cw/2;
    let menitLalu = (candles.length - i) * 1;
    let t = new Date(now.getTime() - menitLalu*60000);
    let jam = String(t.getHours()).padStart(2,'0') + ':' + String(t.getMinutes()).padStart(2,'0');
    ctx.fillText(jam, x, CH+15);
  }
  ctx.fillStyle = '#ffcc00'; ctx.font = 'bold 11px Arial';
  ctx.fillText(String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'), CW+39, CH+15);
  updateIndikator();
}

function updateHarga(){
  let persen = (Math.random()-0.495) * 0.0006;
  harga = harga * (1 + persen);
  let last = candles[candles.length-1];
  last.close = harga;
  last.high = Math.max(last.high, harga);
  last.low = Math.min(last.low, harga);
  if(Math.random()>0.85){
    candles.push({open:last.close, close:last.close, high:last.close, low:last.close});
    if(candles.length>50) candles.shift();
  }
  document.getElementById('hargaNow').innerText = formatHarga(harga);
  document.getElementById('lastUpdate').innerText = 'Update: ' + new Date().toLocaleTimeString('id-ID');
  if(tradeAktif){
    document.getElementById('curPriceTrade').innerText = formatHarga(harga);
    let menang = (tradeAktif.dir==='LONG' && harga>tradeAktif.openPrice) || (tradeAktif.dir==='SHORT' && harga<tradeAktif.openPrice);
    document.getElementById('tradeStatus').innerHTML = menang ? '<span style="color:#00e5ff">🟢 Analisa Kamu Benar Sejauh Ini</span>' : '<span style="color:#ff4d8d">🔴 Analisa Kamu Salah Sejauh Ini</span>';
  }
  draw();
}
setInterval(updateHarga, 800);

function hitungRSI(period=14){
  if(candles.length < period+1) return 50;
  let gains=0, losses=0;
  for(let i=candles.length-period; i<candles.length; i++){
    let diff = candles[i].close - candles[i-1].close;
    if(diff>=0) gains+=diff; else losses+=-diff;
  }
  let avgGain=gains/period, avgLoss=losses/period;
  if(avgLoss===0) return 100;
  let rs = avgGain/avgLoss;
  return 100 - (100/(1+rs));
}
function updateIndikator(){
  let rsi = hitungRSI();
  let rsiEl = document.getElementById('rsiInfo');
  if(rsiEl){
    rsiEl.innerText = `RSI: ${rsi.toFixed(1)} ${rsi>70?'(OVERBOUGHT)':rsi<30?'(OVERSOLD)':''}`;
    rsiEl.style.color = rsi>70 ? '#ff4d8d' : rsi<30 ? '#00e5ff' : '#ffcc00';
  }
  let first = candles[0].close;
  let lastC = candles[candles.length-1].close;
  let change = ((lastC-first)/first)*100;
  let trend = Math.abs(change)<0.05 ? 'SIDEWAYS' : change>0 ? 'UPTREND' : 'DOWNTREND';
  let trendEl = document.getElementById('trendInfo');
  if(trendEl) trendEl.innerText = `Trend: ${trend} (${change.toFixed(2)}%)`;
  let wrEl = document.getElementById('winRateInfo');
  if(wrEl){
    let wr = totalTrade===0 ? 0 : Math.round((winTrade/totalTrade)*100);
    wrEl.innerText = `Win Rate: ${wr}% (${winTrade}/${totalTrade})`;
  }
  let sigText = document.getElementById('signalText');
  let sigReason = document.getElementById('signalReason');
  if(sigText && sigReason){
    if(rsi < 30){ sigText.innerHTML = '🟢 <b>POTENSI LONG</b>'; sigReason.innerText = `RSI ${rsi.toFixed(1)} oversold, biasanya mantul naik.`; }
    else if(rsi > 70){ sigText.innerHTML = '🔴 <b>POTENSI SHORT</b>'; sigReason.innerText = `RSI ${rsi.toFixed(1)} overbought, biasanya koreksi turun.`; }
    else { sigText.innerHTML = '⚪ <b>NETRAL - Tunggu dulu</b>'; sigReason.innerText = `RSI ${rsi.toFixed(1)} di tengah. Sabar bro, jangan FOMO.`; }
  }
}

function gantiPair(){ pairNow = document.getElementById('pairSelect').value; harga = pairPrices[pairNow]; buatCandleAwal(); draw(); updateBadgePasar(); }
function updateBadgePasar(){
  let badge = document.getElementById('marketBadge');
  let hargaEl = document.getElementById('hargaNow');
  if(!badge) return;
  if(['BBCA','BBRI','BMRI','TLKM','ASII','ANTM','GOTO'].includes(pairNow)){ badge.innerText='SAHAM IDX'; badge.className='market-badge saham'; if(hargaEl) hargaEl.className='harga saham'; }
  else if(pairNow==='BTC/USD'||pairNow==='ORBIT/USD'){ badge.innerText='CRYPTO'; badge.className='market-badge crypto'; if(hargaEl) hargaEl.className='harga up'; }
  else if(pairNow==='EUR/USD'){ badge.innerText='FOREX'; badge.className='market-badge forex'; if(hargaEl) hargaEl.className='harga up'; }
  else if(pairNow==='XAU/USD'){ badge.innerText='GOLD'; badge.className='market-badge gold'; if(hargaEl) hargaEl.className='harga up'; }
  if(hargaEl) hargaEl.innerText = formatHarga(harga);
}
function ubahWaktu(d){ waktuTrade = Math.max(30, Math.min(300, waktuTrade+d)); let m=Math.floor(waktuTrade/60), s=waktuTrade%60; document.getElementById('waktuInput').value = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`; }
function ubahInvest(d){ investasi = Math.max(1000, investasi+d); document.getElementById('investInput').value = investasi.toLocaleString('id-ID'); updatePayout(); }
function updatePayout(){ let inv = parseInt(document.getElementById('investInput').value.replace(/\D/g,'')) || 15000; investasi = inv; document.getElementById('payoutText').innerText = 'Rp ' + Math.floor(inv*0.9).toLocaleString('id-ID'); }
document.getElementById('investInput').addEventListener('input', updatePayout); updatePayout();
function updateSaldo(){ document.getElementById('saldo').innerText = 'Rp ' + saldo.toLocaleString('id-ID'); }

auth.onAuthStateChanged(async (user)=>{
  if(user){
    currentUser = user;
    document.getElementById('loginModal').style.display='none';
    document.getElementById('userEmail').innerText = user.email;
    let doc = await db.collection('users').doc(user.uid).get();
    let docAda = (typeof doc.exists === 'function' ? doc.exists() : doc.exists);
    if(docAda){
      let data = doc.data();
      saldo = data.saldo ?? 150000000;
      totalTrade = data.totalTrade || 0;
      winTrade = data.winTrade || 0;
      if(data.history){ document.getElementById('historyList').innerHTML = data.history; document.getElementById('tradeCount').innerText = totalTrade; }
    } else {
      saldo = 150000000;
      totalTrade = 0;
      winTrade = 0;
    }
    updateSaldo();
    if(!docAda){
      simpanKeCloud();
    }
  }
});
async function simpanKeCloud(){
  if(!currentUser) return;
  await db.collection('users').doc(currentUser.uid).set({
    email: currentUser.email, saldo: saldo, totalTrade: totalTrade, winTrade: winTrade,
    history: document.getElementById('historyList').innerHTML,
    lastUpdate: new Date().toISOString()
  });
}
async function loginEmail(){
  let email = document.getElementById('emailInput').value;
  let pass = document.getElementById('passInput').value;
  try{ await auth.signInWithEmailAndPassword(email, pass); }
  catch(e){ document.getElementById('loginError').innerText = 'Login gagal: ' + e.message; }
}
async function daftarEmail(){
  let email = document.getElementById('emailInput').value;
  let pass = document.getElementById('passInput').value;
  try{ await auth.createUserWithEmailAndPassword(email, pass); alert('Berhasil daftar bro!'); }
  catch(e){ document.getElementById('loginError').innerText = 'Daftar gagal: ' + e.message; }
}
function loginGuest(){ document.getElementById('loginModal').style.display='none'; }
function logout(){ auth.signOut(); location.reload(); }

function bukaTrade(dir){
  if(tradeAktif){ alert('Selesaikan latihan dulu bro!'); return; }
  let alasan = document.getElementById('alasan').value.trim();
  if(alasan.length < 5){ alert('Isi dulu alasan analisa lu bro!'); return; }
  if(investasi > saldo){ alert('Saldo latihan kurang bro!'); return; }
  saldo -= investasi; updateSaldo();
  simpanKeCloud();
  tradeAktif = {dir, openPrice:harga, invest:investasi, sisa:waktuTrade, pair:pairNow, alasan};
  document.getElementById('activeTrade').style.display='block';
  document.getElementById('tradeDir').innerText = dir;
  document.getElementById('openPrice').innerText = formatHarga(harga);
  document.getElementById('btnLong').disabled = true;
  document.getElementById('btnShort').disabled = true;
  let sisa = waktuTrade;
  document.getElementById('countdown').innerText = sisa;
  countdownInt = setInterval(()=>{ sisa--; document.getElementById('countdown').innerText = sisa; if(sisa<=0){ clearInterval(countdownInt); selesaiTrade(); } },1000);
}
function selesaiTrade(){
  let menang = (tradeAktif.dir==='LONG' && harga>tradeAktif.openPrice) || (tradeAktif.dir==='SHORT' && harga<tradeAktif.openPrice);
  totalTrade++;
  let hasil = '';
  if(menang){
    winTrade++;
    let reward = Math.floor(tradeAktif.invest*1.9);
    saldo += reward;
    hasil = `<div><span>${tradeAktif.pair} ${tradeAktif.dir}<br><small style="color:#888">${tradeAktif.alasan}</small></span><span class="win">+Rp ${(reward-tradeAktif.invest).toLocaleString('id-ID')} ✅ BENAR</span></div>`;
    alert(`ANALISA BENAR BRO! 🎉\n+Rp ${(reward-tradeAktif.invest).toLocaleString('id-ID')}`);
  } else {
    hasil = `<div><span>${tradeAktif.pair} ${tradeAktif.dir}<br><small style="color:#888">${tradeAktif.alasan}</small></span><span class="loss">-Rp ${tradeAktif.invest.toLocaleString('id-ID')} ❌ SALAH</span></div>`;
    alert(`ANALISA SALAH BRO 😅\nCoba liat lagi candlenya`);
  }
  let list = document.getElementById('historyList');
  if(list.innerHTML.includes('Belum ada')) list.innerHTML='';
  list.innerHTML = hasil + list.innerHTML;
  document.getElementById('tradeCount').innerText = totalTrade;
  tradeAktif = null;
  document.getElementById('activeTrade').style.display='none';
  document.getElementById('btnLong').disabled = false;
  document.getElementById('btnShort').disabled = false;
  document.getElementById('alasan').value = '';
  updateSaldo();
  simpanKeCloud();
}
resize();
updateSaldo();
function updateTimeAxis(){
  let el = document.getElementById('timeAxis');
  if(!el) return;
  let now = new Date();
  let jam = [];
  for(let i=5;i>=0;i--){
    let t = new Date(now.getTime() - i*2*60000);
    let j = String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
    jam.push('<span>'+j+'</span>');
  }
  jam[5] = '<span style="color:#ffcc00">'+jam[5].replace('<span>','').replace('</span>','')+'</span>';
  el.innerHTML = jam.join('');
}
setInterval(updateTimeAxis, 1000);
updateTimeAxis();

