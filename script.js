// ╔══════════════════════════════════════════════════════╗
// ║              AUDIO ENGINE                           ║
// ╚══════════════════════════════════════════════════════╝
const AC = new (window.AudioContext || window.webkitAudioContext)();

function playTone(freq, type='sine', dur=0.3, vol=0.28) {
  try {
    const o=AC.createOscillator(), g=AC.createGain();
    o.connect(g); g.connect(AC.destination);
    o.type=type; o.frequency.value=freq;
    g.gain.setValueAtTime(vol,AC.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,AC.currentTime+dur);
    o.start(); o.stop(AC.currentTime+dur);
  } catch(e){}
}

function playBenar() {
  playTone(880,'sine',0.12,0.38);
  setTimeout(()=>playTone(1320,'sine',0.25,0.3),80);
  setTimeout(()=>playTone(1760,'sine',0.38,0.22),165);
}

function playSalah() {
  playTone(240,'sawtooth',0.18,0.42);
  setTimeout(()=>playTone(190,'sawtooth',0.3,0.42),145);
}

function playClick() { playTone(660,'sine',0.08,0.18); }

function playDeal() {
  [440,520,600].forEach((f,i)=>setTimeout(()=>playTone(f,'triangle',0.08,0.14),i*75));
}

function playSpecial() {
  [660,880,1100].forEach((f,i)=>setTimeout(()=>playTone(f,'square',0.07,0.14),i*95));
}

function playMathUno() {
  [880,1100,1320].forEach((f,i)=>setTimeout(()=>playTone(f,'sine',0.1+i*.05,0.28),i*120));
}

function playWin() {
  [523,659,784,1047].forEach((n,i)=>setTimeout(()=>playTone(n,'sine',0.35,0.38),i*145));
  setTimeout(()=>playTone(1047,'sine',0.6,0.8),600);
}

function playPenalty() {
  [300,260,220].forEach((f,i)=>setTimeout(()=>playTone(f,'sawtooth',0.2,0.35),i*100));
}

document.addEventListener('click',()=>{if(AC.state==='suspended')AC.resume();},{once:true});

// ╔══════════════════════════════════════════════════════╗
// ║              BACKSOUND ENGINE (BGM)                 ║
// ╚══════════════════════════════════════════════════════╝
let bgmPlaying = false;
let bgmNodes = [];
let bgmGainNode = null;
let bgmScheduled = false;
let bgmStartTime = 0;
let bgmLoopTimeout = null;

// ══════════════════════════════════════════════════
//  HYPE GAME BGM — energik, cepat, semangat!
//  BPM: 140 | Beat = 0.4286 detik (60/140)
//  Format: [frekuensi, durasi_detik, volume_relatif]
// ══════════════════════════════════════════════════
const BPM = 140;
const BEAT = 60 / BPM;        // ~0.4286 detik per ketukan
const S = BEAT / 2;           // ~0.2143 detik (1/8 note)
const E = BEAT / 4;           // ~0.107  detik (1/16 note)

// Melodi utama — pentatonik D major, notasi 8bit-ish (square wave)
// Energik, melodi naik-turun yang mudah diingat
const BGM_MELODY = [
  // === PHRASE A — intro ngebeat ===
  [587.33,E,0.7],[739.99,E,0.75],[880,S,0.8],[880,E,0.7],[987.77,E,0.75],
  [880,S,0.7],[739.99,E,0.65],[659.25,E,0.65],
  [587.33,S,0.75],[659.25,E,0.7],[739.99,E,0.7],[880,BEAT,0.85],

  // === PHRASE B — naik dramatis ===
  [987.77,E,0.8],[1046.5,E,0.8],[987.77,E,0.75],[880,E,0.7],
  [739.99,S,0.75],[880,S,0.75],
  [987.77,E,0.8],[1174.66,E,0.85],[1318.51,S,0.9],[1174.66,S,0.8],

  // === PHRASE C — hook yang catchy ===
  [1046.5,E,0.85],[987.77,E,0.8],[880,E,0.75],[739.99,E,0.7],
  [659.25,S,0.7],[739.99,S,0.75],
  [880,E,0.8],[987.77,E,0.8],[1046.5,S,0.85],[880,S,0.75],

  // === PHRASE D — turun + aksen ===
  [739.99,E,0.75],[659.25,E,0.7],[587.33,E,0.7],[493.88,E,0.65],
  [587.33,S,0.75],[659.25,E,0.7],[739.99,E,0.72],
  [587.33,BEAT*1.5,0.8],

  // === PHRASE E — build up lagi ===
  [587.33,E,0.7],[659.25,E,0.72],[739.99,E,0.75],[880,E,0.78],
  [987.77,E,0.82],[1046.5,E,0.85],[1174.66,E,0.88],[1318.51,E,0.9],
  [1318.51,S,0.85],[1174.66,E,0.8],[1046.5,E,0.78],
  [987.77,BEAT,0.85],

  // === PHRASE F — chorus hype! ===
  [1318.51,E,0.9],[1174.66,E,0.85],[1046.5,E,0.82],[880,E,0.8],
  [987.77,S,0.85],[1046.5,S,0.85],
  [1174.66,E,0.88],[1318.51,E,0.9],[1567.98,S,0.95],[1318.51,S,0.85],
  [1174.66,E,0.85],[1046.5,E,0.82],[987.77,S,0.8],[880,S,0.78],
  [739.99,BEAT*0.75,0.75],[587.33,BEAT*0.25,0.8],[587.33,BEAT,0.85],
];

// Bass line — pumping & groovy, sawtooth untuk karakter elektronik
// 4 bar, tiap bar 4 ketukan
const BGM_BASS = [
  // Bar 1 — D → A
  [146.83,S,0.55],[146.83,S,0.5],[220,E,0.45],[0,E,0],
  [146.83,E,0.5],[164.81,E,0.45],[146.83,S,0.5],[0,S,0],
  // Bar 2 — G → D
  [196,S,0.55],[196,S,0.5],[293.66,E,0.45],[0,E,0],
  [196,E,0.5],[220,E,0.45],[196,S,0.5],[0,S,0],
  // Bar 3 — A → E
  [220,S,0.55],[220,S,0.5],[329.63,E,0.45],[0,E,0],
  [220,E,0.5],[246.94,E,0.45],[220,S,0.5],[0,S,0],
  // Bar 4 — G → D → A (turnaround)
  [196,E,0.55],[220,E,0.5],[246.94,E,0.5],[0,E,0],
  [146.83,S,0.55],[164.81,E,0.5],[196,E,0.5],[146.83,BEAT,0.6],
];

// Chord stabs — "plong!" di beat 1 dan 3 tiap bar, bikin groovy
const BGM_CHORDS = [
  // D maj stab  [D,F#,A]
  [[293.66,369.99,440], BEAT*4, 0],
  [[293.66,369.99,440], BEAT*4, 0],
  // A maj stab  [A,C#,E]
  [[220,277.18,329.63],BEAT*4, 0],
  [[220,277.18,329.63],BEAT*4, 0],
];

// Drum pattern — kick & snare & hihat
// Kick: ~60Hz sawtooth burst; Snare: noise burst; HiHat: high sine
const BGM_KICK_TIMES  = [0, BEAT*2, BEAT*4, BEAT*5.5, BEAT*6, BEAT*7]; // per 8-beat phrase
const BGM_SNARE_TIMES = [BEAT, BEAT*3, BEAT*5, BEAT*7];
const BGM_HAT_TIMES   = Array.from({length:16},(_,i)=>i*E); // every 16th note

function bgmPlayDrum(t, masterGain) {
  // KICK
  BGM_KICK_TIMES.forEach(offset => {
    const o = AC.createOscillator(), g = AC.createGain();
    o.connect(g); g.connect(masterGain);
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t + offset);
    o.frequency.exponentialRampToValueAtTime(40, t + offset + 0.12);
    g.gain.setValueAtTime(0.001, t + offset);
    g.gain.linearRampToValueAtTime(0.7, t + offset + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.18);
    o.start(t + offset); o.stop(t + offset + 0.2);
  });

  // SNARE (noise via buffer)
  BGM_SNARE_TIMES.forEach(offset => {
    const bufSize = AC.sampleRate * 0.12;
    const buf = AC.createBuffer(1, bufSize, AC.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const src = AC.createBufferSource();
    const g = AC.createGain();
    const filt = AC.createBiquadFilter();
    filt.type = 'highpass'; filt.frequency.value = 1800;
    src.buffer = buf;
    src.connect(filt); filt.connect(g); g.connect(masterGain);
    g.gain.setValueAtTime(0.001, t + offset);
    g.gain.linearRampToValueAtTime(0.35, t + offset + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.1);
    src.start(t + offset); src.stop(t + offset + 0.15);
  });

  // HI-HAT
  BGM_HAT_TIMES.forEach((offset, i) => {
    const bufSize = AC.sampleRate * 0.04;
    const buf = AC.createBuffer(1, bufSize, AC.sampleRate);
    const data = buf.getChannelData(0);
    for (let j = 0; j < bufSize; j++) data[j] = Math.random() * 2 - 1;
    const src = AC.createBufferSource();
    const g = AC.createGain();
    const filt = AC.createBiquadFilter();
    filt.type = 'highpass'; filt.frequency.value = 8000;
    src.buffer = buf;
    src.connect(filt); filt.connect(g); g.connect(masterGain);
    const vol = (i % 2 === 0) ? 0.12 : 0.07; // downbeat lebih keras
    g.gain.setValueAtTime(0.001, t + offset);
    g.gain.linearRampToValueAtTime(vol, t + offset + 0.003);
    g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.04);
    src.start(t + offset); src.stop(t + offset + 0.05);
  });
}

// ── Seamless loop: lacak posisi audio clock absolut ──
// Kita jadwalkan loop berikutnya SEBELUM loop sekarang selesai
// menggunakan lookahead scheduling (Web Audio best practice).
let bgmNextLoopAt = 0;  // AudioContext time kapan loop berikutnya mulai
const BGM_TOTAL_DUR = BGM_MELODY.reduce((s,[,d])=>s+d,0);
const LOOKAHEAD = 0.3; // jadwalkan 300ms sebelum loop habis

function bgmScheduleOneLoop(startAt) {
  if (!bgmPlaying) return;
  const mg = bgmGainNode;

  // === MELODI ===
  let t = startAt;
  BGM_MELODY.forEach(([freq, dur, vol]) => {
    if (freq === 0) { t += dur; return; }
    const o1 = AC.createOscillator(), g1 = AC.createGain();
    const o2 = AC.createOscillator(), g2 = AC.createGain();
    o1.connect(g1); g1.connect(mg);
    o2.connect(g2); g2.connect(mg);
    o1.type = 'square';   o1.frequency.value = freq;
    o2.type = 'triangle'; o2.frequency.value = freq * 1.003;
    const v1 = vol * 0.38, v2 = vol * 0.22;
    g1.gain.setValueAtTime(0.001, t);
    g1.gain.linearRampToValueAtTime(v1, t + 0.01);
    g1.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.85);
    g2.gain.setValueAtTime(0.001, t);
    g2.gain.linearRampToValueAtTime(v2, t + 0.01);
    g2.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.9);
    o1.start(t); o1.stop(t + dur);
    o2.start(t); o2.stop(t + dur);
    t += dur;
  });

  // === BASS ===
  const bassTotalDur = BGM_BASS.reduce((s,[,d])=>s+d,0);
  const bassLoops = Math.ceil(BGM_TOTAL_DUR / bassTotalDur);
  let tb = startAt;
  for (let rep = 0; rep < bassLoops; rep++) {
    BGM_BASS.forEach(([freq, dur, vol]) => {
      if (freq === 0 || vol === 0) { tb += dur; return; }
      const o = AC.createOscillator(), g = AC.createGain();
      const f = AC.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = 400;
      o.connect(f); f.connect(g); g.connect(mg);
      o.type = 'sawtooth'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.001, tb);
      g.gain.linearRampToValueAtTime(vol * 0.65, tb + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, tb + dur * 0.88);
      o.start(tb); o.stop(tb + dur);
      tb += dur;
    });
  }

  // === CHORD STABS ===
  const stabDur = BEAT * 4;
  const stabLoops = Math.ceil(BGM_TOTAL_DUR / (stabDur * BGM_CHORDS.length));
  let tc = startAt;
  for (let rep = 0; rep < stabLoops; rep++) {
    BGM_CHORDS.forEach(([notes]) => {
      [tc, tc + BEAT * 2].forEach((ts, si) => {
        notes.forEach(freq => {
          const o = AC.createOscillator(), g = AC.createGain();
          o.connect(g); g.connect(mg);
          o.type = 'sine'; o.frequency.value = freq;
          const vv = si === 0 ? 0.1 : 0.08;
          g.gain.setValueAtTime(0.001, ts);
          g.gain.linearRampToValueAtTime(vv, ts + 0.015);
          g.gain.exponentialRampToValueAtTime(0.001, ts + 0.2);
          o.start(ts); o.stop(ts + 0.25);
        });
      });
      tc += stabDur;
    });
  }

  // === DRUM ===
  const drumPhrase = BEAT * 8;
  const drumLoops = Math.ceil(BGM_TOTAL_DUR / drumPhrase);
  for (let rep = 0; rep < drumLoops; rep++) {
    bgmPlayDrum(startAt + rep * drumPhrase, mg);
  }
}

function bgmScheduleLoop() {
  if (!bgmPlaying) return;
  if (AC.state === 'suspended') AC.resume();

  // Setup masterGain sekali saja
  if (!bgmGainNode) {
    bgmGainNode = AC.createGain();
    bgmGainNode.gain.value = 0.42;
    bgmGainNode.connect(AC.destination);
  }

  // Mulai loop pertama tepat sekarang
  bgmNextLoopAt = AC.currentTime + 0.05;
  bgmScheduleOneLoop(bgmNextLoopAt);
  bgmNextLoopAt += BGM_TOTAL_DUR;

  // Fungsi penjadwal yang jalan terus — cek setiap 100ms
  // Kalau loop berikutnya akan mulai dalam < LOOKAHEAD detik, jadwalkan sekarang
  function tick() {
    if (!bgmPlaying) return;
    if (AC.state === 'suspended') AC.resume();
    const timeUntilNext = bgmNextLoopAt - AC.currentTime;
    if (timeUntilNext < LOOKAHEAD) {
      bgmScheduleOneLoop(bgmNextLoopAt);
      bgmNextLoopAt += BGM_TOTAL_DUR;
    }
    bgmLoopTimeout = setTimeout(tick, 100);
  }
  bgmLoopTimeout = setTimeout(tick, 100);
}

function updateBGMButtons(isOn) {
  // Tombol floating (menu/setup)
  const btn = document.getElementById('bgm-btn');
  // Tombol di header game
  const btnGame = document.getElementById('bgm-btn-game');
  if (isOn) {
    if(btn){ btn.textContent='🎵'; btn.style.background='rgba(249,115,22,.4)'; btn.style.borderColor='rgba(249,115,22,.8)'; }
    if(btnGame){ btnGame.textContent='🎵'; btnGame.classList.add('bgm-on'); }
  } else {
    if(btn){ btn.textContent='🔇'; btn.style.background='rgba(255,255,255,.12)'; btn.style.borderColor='rgba(255,255,255,.2)'; }
    if(btnGame){ btnGame.textContent='🔇'; btnGame.classList.remove('bgm-on'); }
  }
}

function startBGM() {
  if (bgmPlaying) return;
  bgmPlaying = true;
  if (AC.state === 'suspended') AC.resume();
  if (!bgmGainNode) {
    bgmGainNode = AC.createGain();
    bgmGainNode.gain.value = 0.38;
    bgmGainNode.connect(AC.destination);
  }
  bgmGainNode.gain.setValueAtTime(0.001, AC.currentTime);
  bgmGainNode.gain.linearRampToValueAtTime(0.38, AC.currentTime + 0.8);
  bgmScheduleLoop();
  updateBGMButtons(true);
}

function stopBGM() {
  bgmPlaying = false;
  if (bgmLoopTimeout) { clearTimeout(bgmLoopTimeout); bgmLoopTimeout = null; }
  if (bgmGainNode) {
    bgmGainNode.gain.linearRampToValueAtTime(0.001, AC.currentTime + 0.5);
    setTimeout(() => {
      if (bgmGainNode) {
        try { bgmGainNode.disconnect(); } catch(e){}
        bgmGainNode = null;
      }
    }, 600);
  }
  bgmNodes = [];
  updateBGMButtons(false);
}

function toggleBGM() {
  playClick();
  if (bgmPlaying) stopBGM();
  else startBGM();
}

// Auto-start BGM saat pengguna pertama kali berinteraksi
document.addEventListener('click', () => {
  if (!bgmPlaying) startBGM();
}, { once: true });

// ╔══════════════════════════════════════════════════════╗
// ║              BANK SOAL LENGKAP SMA                  ║
// ╚══════════════════════════════════════════════════════╝
const SOAL = {
  persamaan_linear:{
    nama:"Persamaan Linear",kelas:10,
    soal:[
      {soal:"Selesaikan: 3x + 7 = 22. Nilai x?",jawaban:"5",diff:"mudah"},
      {soal:"Jika 2x - 5 = 11, maka x = ?",jawaban:"8",diff:"mudah"},
      {soal:"Selesaikan: 5x + 3 = 3x + 11. Nilai x?",jawaban:"4",diff:"mudah"},
      {soal:"Jika 4(x - 2) = 16, maka x = ?",jawaban:"6",diff:"sedang"},
      {soal:"Selesaikan: 2(3x + 1) = 5x + 8. Nilai x?",jawaban:"6",diff:"sedang"},
      {soal:"Jika 7x - 3(x + 2) = 10, maka x = ?",jawaban:"4",diff:"sedang"},
      {soal:"Selesaikan: (x+3)/2 = (2x-1)/3. Nilai x?",jawaban:"11",diff:"sulit"},
      {soal:"Jika 3(2x-4) - 2(x+3) = 8, maka x = ?",jawaban:"5",diff:"sulit"},
      {soal:"Nilai x jika 6x - 3 = 3x + 9?",jawaban:"4",diff:"mudah"},
      {soal:"Selesaikan: 8 - 2x = x - 4. Nilai x?",jawaban:"4",diff:"sedang"},
    ]
  },
  pertidaksamaan:{
    nama:"Pertidaksamaan",kelas:10,
    soal:[
      {soal:"Tentukan x: 2x + 3 > 11. Jawab x > ?",jawaban:"4",diff:"mudah"},
      {soal:"Jika 5x - 2 ≤ 18, maka x ≤ ?",jawaban:"4",diff:"mudah"},
      {soal:"Selesaikan: 3x - 7 < 2. Jawab x < ?",jawaban:"3",diff:"mudah"},
      {soal:"Jika -2x + 6 ≥ 2, maka x ≤ ?",jawaban:"2",diff:"sedang"},
      {soal:"Tentukan x: 4(x-1) < 2x + 6. x < ?",jawaban:"5",diff:"sedang"},
      {soal:"Jika x² - 5x + 6 > 0, maka x < 2 atau x > ?",jawaban:"3",diff:"sulit"},
      {soal:"Batas atas: 3x + 5 < 2x + 9. x < ?",jawaban:"4",diff:"mudah"},
    ]
  },
  fungsi:{
    nama:"Fungsi",kelas:10,
    soal:[
      {soal:"Jika f(x) = 2x + 3, maka f(4) = ?",jawaban:"11",diff:"mudah"},
      {soal:"Jika f(x) = x² - 2, maka f(3) = ?",jawaban:"7",diff:"mudah"},
      {soal:"Jika g(x) = 3x - 1, maka g(5) = ?",jawaban:"14",diff:"mudah"},
      {soal:"Jika f(x) = x² + 2x - 3, maka f(2) = ?",jawaban:"5",diff:"sedang"},
      {soal:"Diketahui f(x) = 2x + 1 dan g(x) = x - 3. Hitung (f∘g)(4).",jawaban:"3",diff:"sedang"},
      {soal:"f(x) = x² + 3x. Nilai f(-2) = ?",jawaban:"-2",diff:"mudah"},
      {soal:"Jika f(x) = 3x + 2, maka f⁻¹(11) = ?",jawaban:"3",diff:"sedang"},
      {soal:"f(x) = 2x - 4. Nilai x jika f(x) = 0?",jawaban:"2",diff:"mudah"},
    ]
  },
  trigonometri:{
    nama:"Trigonometri Dasar",kelas:10,
    soal:[
      {soal:"Nilai sin 30° = ?",jawaban:"0,5",diff:"mudah",gambar:`<svg viewBox="0 0 170 130" width="170" height="130" xmlns="http://www.w3.org/2000/svg"><polygon points="30,110 150,110 30,55" fill="rgba(59,130,246,0.13)" stroke="#60A5FA" stroke-width="2"/><rect x="30" y="104" width="7" height="7" fill="none" stroke="#60A5FA" stroke-width="1.5"/><text x="18" y="85" font-size="11" fill="#FCD34D" font-weight="bold">1</text><text x="82" y="126" font-size="11" fill="#4ADE80" font-weight="bold">√3</text><text x="97" y="75" font-size="11" fill="#F97316" font-weight="bold">2</text><text x="152" y="106" font-size="10" fill="#A5B4FC">30°</text><path d="M138,110 A12,12 0 0,0 130,103" fill="none" stroke="#A5B4FC" stroke-width="1.5"/><text x="10" y="52" font-size="10" fill="#FCD34D">60°</text><path d="M30,70 A12,12 0 0,1 40,63" fill="none" stroke="#FCD34D" stroke-width="1.5"/><text x="58" y="80" font-size="10" fill="#60A5FA">sin 30° = ?</text></svg>`},
      {soal:"Nilai cos 60° = ?",jawaban:"0,5",diff:"mudah"},
      {soal:"Nilai tan 45° = ?",jawaban:"1",diff:"mudah"},
      {soal:"Nilai sin 90° = ?",jawaban:"1",diff:"mudah"},
      {soal:"Nilai cos 0° = ?",jawaban:"1",diff:"mudah"},
      {soal:"Nilai sin 60° = ?",jawaban:"akar3/2",tipe:"mc",diff:"sedang"},
      {soal:"Nilai tan 60° = ?",jawaban:"akar3",tipe:"mc",diff:"sedang"},
      {soal:"Jika sin α = 3/5 pada segitiga siku-siku berikut, maka cos α = ?",jawaban:"4/5",diff:"sedang",gambar:`<svg viewBox="0 0 170 130" width="170" height="130" xmlns="http://www.w3.org/2000/svg"><polygon points="30,110 130,110 30,30" fill="rgba(59,130,246,0.15)" stroke="#60A5FA" stroke-width="2"/><rect x="30" y="104" width="8" height="8" fill="none" stroke="#60A5FA" stroke-width="1.5"/><text x="18" y="68" font-size="12" fill="#FCD34D" font-weight="bold">3</text><text x="74" y="126" font-size="12" fill="#4ADE80" font-weight="bold">4</text><text x="82" y="62" font-size="12" fill="#F97316" font-weight="bold">5</text><text x="36" y="98" font-size="11" fill="#A5B4FC">α</text><path d="M42,110 A12,12 0 0,0 30,98" fill="none" stroke="#A5B4FC" stroke-width="1.5"/></svg>`},
      {soal:"sin²30° + cos²30° = ?",jawaban:"1",diff:"mudah"},
      {soal:"Nilai cos 180° = ?",jawaban:"-1",diff:"mudah"},
    ]
  },
  spldv:{
    nama:"Sistem Persamaan Linear",kelas:10,
    soal:[
      {soal:"SPLDV: x+y=5 dan x-y=1. Nilai x = ?",jawaban:"3",diff:"mudah"},
      {soal:"SPLDV: x+y=5 dan x-y=1. Nilai y = ?",jawaban:"2",diff:"mudah"},
      {soal:"SPLDV: 2x+y=7 dan x+y=5. Nilai x = ?",jawaban:"2",diff:"sedang"},
      {soal:"SPLDV: 2x+y=7 dan x+y=5. Nilai y = ?",jawaban:"3",diff:"sedang"},
      {soal:"SPLDV: 3x-2y=8 dan x+y=6. Nilai x = ?",jawaban:"4",diff:"sedang"},
      {soal:"SPLDV: 3x+2y=12 dan 2x-y=1. Nilai y = ?",jawaban:"3",diff:"sulit"},
      {soal:"2 buku + 1 pensil = Rp7000, 1 buku + 2 pensil = Rp5000. Harga buku = Rp?",jawaban:"3000",diff:"sulit"},
    ]
  },
  aritmatika:{
    nama:"Barisan Aritmatika",kelas:10,
    soal:[
      {soal:"Suku ke-10 dari 2, 5, 8, 11, ... = ?",jawaban:"29",diff:"mudah"},
      {soal:"Suku ke-5 dari 3, 7, 11, 15, ... = ?",jawaban:"19",diff:"mudah"},
      {soal:"Jumlah 10 suku pertama: 1+3+5+7+... = ?",jawaban:"100",diff:"mudah"},
      {soal:"Beda dari 3, 7, 11, 15 = ?",jawaban:"4",diff:"mudah"},
      {soal:"Suku ke-7 dari 10, 7, 4, 1, ... = ?",jawaban:"-8",diff:"sedang"},
      {soal:"Jumlah 5 suku pertama 2+5+8+11+14 = ?",jawaban:"40",diff:"sedang"},
      {soal:"a₁=6, b=3. Tentukan U₁₂!",jawaban:"39",diff:"sedang"},
      {soal:"Suku ke-15 dari 1, 4, 7, 10, ... = ?",jawaban:"43",diff:"sulit"},
      {soal:"Jika U₅=22 dan U₈=34, beda barisan = ?",jawaban:"4",diff:"sulit"},
    ]
  },
  geometri_deret:{
    nama:"Barisan & Deret Geometri",kelas:10,
    soal:[
      {soal:"Rasio dari 2, 6, 18, 54, ... = ?",jawaban:"3",diff:"mudah"},
      {soal:"Suku ke-4 dari 3, 6, 12, ... = ?",jawaban:"24",diff:"mudah"},
      {soal:"Suku ke-5 dari 2, 4, 8, 16, ... = ?",jawaban:"32",diff:"mudah"},
      {soal:"Jumlah 4 suku pertama 1+2+4+8 = ?",jawaban:"15",diff:"sedang"},
      {soal:"Suku ke-6 dari 1, 3, 9, 27, ... = ?",jawaban:"243",diff:"sedang"},
      {soal:"a₁=5, r=2. Hitung U₅!",jawaban:"80",diff:"sedang"},
      {soal:"Jumlah tak hingga dari 8+4+2+1+... = ?",jawaban:"16",diff:"sulit"},
    ]
  },
  limit:{
    nama:"Limit Fungsi",kelas:11,
    soal:[
      {soal:"lim(x→2) (x²-4)/(x-2) = ?",jawaban:"4",diff:"mudah"},
      {soal:"lim(x→3) (x²-9)/(x-3) = ?",jawaban:"6",diff:"mudah"},
      {soal:"lim(x→0) (sin x)/x = ?",jawaban:"1",diff:"sedang"},
      {soal:"lim(x→∞) (2x+1)/(x+3) = ?",jawaban:"2",diff:"sedang"},
      {soal:"lim(x→1) (x³-1)/(x-1) = ?",jawaban:"3",diff:"sedang"},
      {soal:"lim(x→4) (x²-16)/(x-4) = ?",jawaban:"8",diff:"mudah"},
      {soal:"lim(x→∞) (3x²+2)/(x²-1) = ?",jawaban:"3",diff:"sedang"},
      {soal:"lim(x→0) (1-cos x)/x² = ?",jawaban:"0,5",diff:"sulit"},
      {soal:"lim(x→2) (x²-x-2)/(x-2) = ?",jawaban:"3",diff:"sedang"},
    ]
  },
  turunan:{
    nama:"Turunan",kelas:11,
    soal:[
      {soal:"Turunan f(x) = x³ = ?",jawaban:"3x²",tipe:"mc",diff:"mudah"},
      {soal:"f'(x) jika f(x) = 5x² = ?",jawaban:"10x",tipe:"mc",diff:"mudah"},
      {soal:"Turunan f(x) = 4x + 7 = ?",jawaban:"4",diff:"mudah"},
      {soal:"f'(x) jika f(x) = x⁴ - 3x² + 2 = ?",jawaban:"4x³-6x",tipe:"mc",diff:"sedang"},
      {soal:"Jika f(x) = 2x³ + x², maka f'(2) = ?",jawaban:"28",diff:"sedang"},
      {soal:"Turunan sin(x) = ?",jawaban:"cos(x)",tipe:"mc",diff:"sedang"},
      {soal:"Turunan cos(x) = ?",jawaban:"-sin(x)",tipe:"mc",diff:"sedang"},
      {soal:"f(x)=(x+2)(x-3). Nilai f'(0) = ?",jawaban:"-1",diff:"sulit"},
      {soal:"f(x)=x²-4x+3, nilai x saat f'(x)=0 = ?",jawaban:"2",diff:"sulit"},
    ]
  },
  integral:{
    nama:"Integral Dasar",kelas:11,
    soal:[
      {soal:"∫ 2x dx = ?",jawaban:"x²+C",tipe:"mc",diff:"mudah"},
      {soal:"∫ 3x² dx = ?",jawaban:"x³+C",tipe:"mc",diff:"mudah"},
      {soal:"∫₀² 2x dx = ?",jawaban:"4",diff:"mudah"},
      {soal:"∫₁³ (2x+1) dx = ?",jawaban:"12",diff:"sedang"},
      {soal:"∫ 4x³ dx = ?",jawaban:"x⁴+C",tipe:"mc",diff:"mudah"},
      {soal:"∫₀¹ x² dx = ?",jawaban:"1/3",diff:"sedang"},
      {soal:"∫ 6x² dx = ?",jawaban:"2x³+C",tipe:"mc",diff:"sedang"},
      {soal:"∫₀² (4x³+2x) dx = ?",jawaban:"20",diff:"sulit"},
      {soal:"∫ 5 dx = ?",jawaban:"5x+C",tipe:"mc",diff:"mudah"},
      {soal:"∫₁² 3x² dx = ?",jawaban:"7",diff:"sedang"},
    ]
  },
  matriks:{
    nama:"Matriks",kelas:11,
    soal:[
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 2 \\\\ 3 & 4 \\end{smallmatrix}\\right)$. Nilai $a_{12}$ = ?",jawaban:"2",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 5 & 7 \\\\ 2 & 9 \\end{smallmatrix}\\right)$. Nilai $a_{21}$ = ?",jawaban:"2",diff:"mudah"},
      {soal:"Matriks $A$ berordo $2 \\times 3$ dan $B$ berordo $3 \\times 4$. Ordo matriks $AB$ = ?",jawaban:"2x4",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 2 & 1 \\\\ 0 & 3 \\end{smallmatrix}\\right)$. Nilai $\\det(A)$ = ?",jawaban:"6",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 3 & 1 \\\\ 2 & 4 \\end{smallmatrix}\\right)$. Nilai $\\det(A)$ = ?",jawaban:"10",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 4 & 3 \\\\ 2 & 1 \\end{smallmatrix}\\right)$. Nilai $\\det(A)$ = ?",jawaban:"-2",diff:"sedang"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 2 \\\\ 3 & 4 \\end{smallmatrix}\\right)$. Elemen baris 1 kolom 2 dari $A^T$ = ?",jawaban:"3",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 5 & 0 \\\\ 1 & 6 \\end{smallmatrix}\\right)$. Elemen baris 2 kolom 1 dari $A^T$ = ?",jawaban:"0",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 2 \\\\ 3 & 4 \\end{smallmatrix}\\right)$ dan $B = \\left(\\begin{smallmatrix} 5 & 6 \\\\ 7 & 8 \\end{smallmatrix}\\right)$. Elemen baris 2 kolom 2 dari $A+B$ = ?",jawaban:"12",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 4 & 3 \\\\ 1 & 2 \\end{smallmatrix}\\right)$ dan $B = \\left(\\begin{smallmatrix} 1 & 1 \\\\ 0 & 1 \\end{smallmatrix}\\right)$. Elemen baris 1 kolom 1 dari $A-B$ = ?",jawaban:"3",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 2 & 1 \\\\ 0 & 4 \\end{smallmatrix}\\right)$. Elemen baris 2 kolom 2 dari $3A$ = ?",jawaban:"12",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 2 \\\\ 3 & 4 \\end{smallmatrix}\\right)$. Elemen baris 2 kolom 2 dari $2A$ = ?",jawaban:"8",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 2 \\\\ 3 & 4 \\end{smallmatrix}\\right)$ dan $I = \\left(\\begin{smallmatrix} 1 & 0 \\\\ 0 & 1 \\end{smallmatrix}\\right)$. Elemen baris 1 kolom 1 dari $A \\times I$ = ?",jawaban:"1",diff:"sedang"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 2 \\\\ 0 & 1 \\end{smallmatrix}\\right)$ dan $B = \\left(\\begin{smallmatrix} 3 \\\\ 1 \\end{smallmatrix}\\right)$. Elemen baris 1 dari $A \\times B$ = ?",jawaban:"5",diff:"sedang"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 2 & 1 \\\\ 3 & 4 \\end{smallmatrix}\\right)$ dan $B = \\left(\\begin{smallmatrix} 1 & 0 \\\\ 2 & 1 \\end{smallmatrix}\\right)$. Elemen baris 1 kolom 2 dari $A \\times B$ = ?",jawaban:"1",diff:"sulit"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 2 & 1 \\\\ 1 & 1 \\end{smallmatrix}\\right)$. Elemen baris 1 kolom 1 dari $A^{-1}$ = ?",jawaban:"1",diff:"sulit"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 3 & 1 \\\\ 5 & 2 \\end{smallmatrix}\\right)$. Nilai $\\det(A)$ = ?",jawaban:"1",diff:"sedang"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} k & 2 \\\\ 3 & 4 \\end{smallmatrix}\\right)$ dan $\\det(A) = 10$. Nilai $k$ = ?",jawaban:"4",diff:"sulit"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 1 & 0 \\\\ 0 & 1 \\end{smallmatrix}\\right)$. Matriks $A$ disebut matriks apa?",jawaban:"identitas",diff:"mudah"},
      {soal:"Diketahui $A = \\left(\\begin{smallmatrix} 2 & 4 \\\\ 1 & 3 \\end{smallmatrix}\\right)$. Nilai $\\det(A^T)$ = ?",jawaban:"2",diff:"sulit"},
    ]
  },
  peluang:{
    nama:"Peluang",kelas:11,
    soal:[
      {soal:"Dadu dilempar. Peluang muncul angka 3 = ?",jawaban:"1/6",diff:"mudah"},
      {soal:"Koin dilempar 1x. Peluang muncul angka = ?",jawaban:"1/2",diff:"mudah"},
      {soal:"Dari 52 kartu remi, peluang ambil kartu as = ?",jawaban:"1/13",diff:"sedang"},
      {soal:"Peluang angka genap dari dadu = ?",jawaban:"1/2",diff:"mudah"},
      {soal:"Dari 10 bola (4 merah, 6 biru), peluang bola merah = ?",jawaban:"2/5",diff:"sedang"},
      {soal:"Dadu 1x. Peluang prima (2,3,5) = ?",jawaban:"1/2",diff:"sedang"},
    ]
  },
  statistik:{
    nama:"Statistik",kelas:11,
    soal:[
      {soal:"Data: 4,6,8,10,12. Mean = ?",jawaban:"8",diff:"mudah"},
      {soal:"Data: 3,5,7,9,11. Mean = ?",jawaban:"7",diff:"mudah"},
      {soal:"Data: 2,4,6,8. Mean = ?",jawaban:"5",diff:"mudah"},
      {soal:"Data: 1,3,5,7,9. Median = ?",jawaban:"5",diff:"mudah"},
      {soal:"Data: 4,4,6,7,8. Modus = ?",jawaban:"4",diff:"mudah"},
      {soal:"Jangkauan dari 3,7,12,18,25 = ?",jawaban:"22",diff:"sedang"},
      {soal:"Data: 10,20,30,40,50. Rata-rata = ?",jawaban:"30",diff:"mudah"},
    ]
  },
  integral_lanjut:{
    nama:"Integral Lanjutan",kelas:12,
    soal:[
      {soal:"∫ sin x dx = ?",jawaban:"-cos(x)+C",tipe:"mc",diff:"sedang"},
      {soal:"∫ cos x dx = ?",jawaban:"sin(x)+C",tipe:"mc",diff:"sedang"},
      {soal:"∫₀^π sin x dx = ?",jawaban:"2",diff:"sedang"},
      {soal:"∫ e^x dx = ?",jawaban:"e^x+C",tipe:"mc",diff:"mudah"},
      {soal:"∫ 1/x dx = ?",jawaban:"ln|x|+C",tipe:"mc",diff:"sedang"},
      {soal:"∫₁^e (1/x) dx = ?",jawaban:"1",diff:"sedang"},
      {soal:"∫ 2sin(2x) dx = ?",jawaban:"-cos(2x)+C",tipe:"mc",diff:"sulit"},
    ]
  },
  program_linear:{
    nama:"Program Linear",kelas:12,
    soal:[
      {soal:"Titik pojok (0,0),(4,0),(0,3). Nilai max dari 2x+3y = ?",jawaban:"9",diff:"sedang"},
      {soal:"Nilai min z=x+y dengan x+y≥5, x≥0, y≥0 = ?",jawaban:"5",diff:"mudah"},
      {soal:"Titik pojok (2,4). Nilai z=3x+2y = ?",jawaban:"14",diff:"mudah"},
      {soal:"Titik pojok (0,6). Nilai z=5x+4y = ?",jawaban:"24",diff:"mudah"},
      {soal:"z=2x+5y, titik (3,2). Nilai z = ?",jawaban:"16",diff:"mudah"},
      {soal:"z=x+2y, titik (4,5). Nilai z = ?",jawaban:"14",diff:"mudah"},
    ]
  },
  kombinatorika:{
    nama:"Kombinatorika",kelas:12,
    soal:[
      {soal:"Nilai 5! = ?",jawaban:"120",diff:"mudah"},
      {soal:"Nilai 4! = ?",jawaban:"24",diff:"mudah"},
      {soal:"P(5,3) = ? (permutasi)",jawaban:"60",diff:"sedang"},
      {soal:"C(5,2) = ? (kombinasi)",jawaban:"10",diff:"sedang"},
      {soal:"C(6,3) = ?",jawaban:"20",diff:"sedang"},
      {soal:"P(4,2) = ?",jawaban:"12",diff:"mudah"},
      {soal:"6! / 4! = ?",jawaban:"30",diff:"sedang"},
      {soal:"C(10,1) = ?",jawaban:"10",diff:"mudah"},
    ]
  },
  logaritma:{
    nama:"Eksponen & Logaritma",kelas:10,
    soal:[
      {soal:"²log 32 = ?",jawaban:"5",diff:"mudah"},
      {soal:"³log 81 = ?",jawaban:"4",diff:"mudah"},
      {soal:"log 1000 (basis 10) = ?",jawaban:"3",diff:"mudah"},
      {soal:"⁵log 125 = ?",jawaban:"3",diff:"mudah"},
      {soal:"Jika log 2 = 0,301, maka log 8 = ?",jawaban:"0,903",diff:"sedang"},
      {soal:"⁴log 64 = ?",jawaban:"3",diff:"sedang"},
      {soal:"²log 128 = ?",jawaban:"7",diff:"sedang"},
      {soal:"⁷log 49 = ?",jawaban:"2",diff:"mudah"},
      {soal:"Jika log 3 = 0,477, maka log 9 = ?",jawaban:"0,954",diff:"sedang"},
      {soal:"Nilai 2³ × 2⁴ = ?",jawaban:"128",diff:"mudah"},
      {soal:"Nilai (3²)³ = ?",jawaban:"729",diff:"mudah"},
      {soal:"Nilai 5⁰ = ?",jawaban:"1",diff:"mudah"},
      {soal:"Nilai 4^(1/2) = ?",jawaban:"2",diff:"mudah"},
      {soal:"Nilai 27^(1/3) = ?",jawaban:"3",diff:"sedang"},
      {soal:"Sederhanakan: 2⁵ / 2³ = ?",jawaban:"4",diff:"mudah"},
      {soal:"Nilai 8^(2/3) = ?",jawaban:"4",diff:"sedang"},
      {soal:"Jika 2ˣ = 16, maka x = ?",jawaban:"4",diff:"sedang"},
      {soal:"Jika 3ˣ = 27, maka x = ?",jawaban:"3",diff:"mudah"},
      {soal:"²log 1 = ?",jawaban:"0",diff:"mudah"},
      {soal:"log(10 × 100) = log 10 + log 100 = ?",jawaban:"3",diff:"sedang"},
      {soal:"Jika log 5 = 0,699, maka log 50 = ?",jawaban:"1,699",diff:"sedang"},
      {soal:"²log 4 + ²log 8 = ?",jawaban:"5",diff:"sulit"},
      {soal:"Nilai (2³ × 3²) / (2 × 3) = ?",jawaban:"12",diff:"sulit"},
    ]
  },
  vektor:{
    nama:"Vektor",kelas:10,
    soal:[
      {soal:"Vektor a=(3,4). Panjang |a| = ?",jawaban:"5",diff:"mudah",gambar:`<svg viewBox="0 0 160 140" width="160" height="140" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="115" x2="150" y2="115" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><line x1="20" y1="10" x2="20" y2="120" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><text x="152" y="119" font-size="10" fill="rgba(255,255,255,0.5)">x</text><text x="22" y="10" font-size="10" fill="rgba(255,255,255,0.5)">y</text><line x1="20" y1="115" x2="20" y2="55" stroke="rgba(252,211,77,0.4)" stroke-width="1" stroke-dasharray="3,3"/><line x1="20" y1="115" x2="80" y2="115" stroke="rgba(252,211,77,0.4)" stroke-width="1" stroke-dasharray="3,3"/><line x1="20" y1="115" x2="80" y2="55" stroke="#F97316" stroke-width="2.5" marker-end="url(#arr)"/><defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L8,3 z" fill="#F97316"/></marker></defs><text x="44" y="128" font-size="10" fill="#FCD34D">3</text><text x="4" y="88" font-size="10" fill="#FCD34D">4</text><text x="52" y="78" font-size="11" fill="#F97316" font-weight="bold">|a|=?</text><text x="14" y="128" font-size="9" fill="rgba(255,255,255,0.5)">O</text></svg>`},
      {soal:"Vektor a=(5,12). Panjang |a| = ?",jawaban:"13",diff:"mudah"},
      {soal:"a=(2,3), b=(4,1). a+b = (6, ?)",jawaban:"4",diff:"mudah"},
      {soal:"a=(5,3), b=(2,1). a-b = (3, ?)",jawaban:"2",diff:"mudah"},
      {soal:"2×(3,4) = (6, ?)",jawaban:"8",diff:"mudah"},
      {soal:"a=(1,2), b=(3,4). a·b (dot product) = ?",jawaban:"11",diff:"sedang"},
      {soal:"a=(2,0), b=(0,3). a·b = ?",jawaban:"0",diff:"sedang",gambar:`<svg viewBox="0 0 160 140" width="160" height="140" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="110" x2="150" y2="110" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><line x1="20" y1="10" x2="20" y2="120" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><text x="152" y="114" font-size="9" fill="rgba(255,255,255,0.45)">x</text><text x="22" y="10" font-size="9" fill="rgba(255,255,255,0.45)">y</text><defs><marker id="va" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#F97316"/></marker><marker id="vb" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#4ADE80"/></marker></defs><line x1="20" y1="110" x2="110" y2="110" stroke="#F97316" stroke-width="2.5" marker-end="url(#va)"/><line x1="20" y1="110" x2="20" y2="40" stroke="#4ADE80" stroke-width="2.5" marker-end="url(#vb)"/><rect x="20" y="104" width="6" height="6" fill="none" stroke="#FCD34D" stroke-width="1.5"/><text x="55" y="126" font-size="11" fill="#F97316" font-weight="bold">a=(2,0)</text><text x="25" y="72" font-size="11" fill="#4ADE80" font-weight="bold">b=(0,3)</text></svg>`},
      {soal:"Vektor a=(0,5). Panjang |a| = ?",jawaban:"5",diff:"mudah"},
      {soal:"a=(3,4), b=(3,4). a·b = ?",jawaban:"25",diff:"sedang"},
      {soal:"Jika a=(6,8), maka vektor satuan: komponen x = ?",jawaban:"0,6",diff:"sulit"},
      {soal:"a=(1,2,2). Panjang |a| = ?",jawaban:"3",diff:"sedang"},
      {soal:"a=(2,1), b=(-1,3). a+b = (1, ?)",jawaban:"4",diff:"sedang"},
      {soal:"Proyeksi skalar a=(3,4) pada b=(1,0) = ?",jawaban:"3",diff:"sulit",gambar:`<svg viewBox="0 0 170 130" width="170" height="130" xmlns="http://www.w3.org/2000/svg"><line x1="15" y1="95" x2="155" y2="95" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/><line x1="15" y1="10" x2="15" y2="100" stroke="rgba(255,255,255,0.25)" stroke-width="1.5"/><defs><marker id="arb" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#60A5FA"/></marker><marker id="ara" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#F97316"/></marker></defs><line x1="15" y1="95" x2="145" y2="95" stroke="#60A5FA" stroke-width="2" marker-end="url(#arb)"/><line x1="15" y1="95" x2="75" y2="35" stroke="#F97316" stroke-width="2" marker-end="url(#ara)"/><line x1="75" y1="35" x2="75" y2="95" stroke="#4ADE80" stroke-width="1.5" stroke-dasharray="4,3"/><rect x="75" y="89" width="6" height="6" fill="none" stroke="#4ADE80" stroke-width="1.2"/><text x="38" y="110" font-size="10" fill="#FCD34D" font-weight="bold">proj = 3</text><text x="40" y="58" font-size="10" fill="#F97316">a=(3,4)</text><text x="130" y="109" font-size="10" fill="#60A5FA">b=(1,0)</text></svg>`},
    ]
  },
  fungsi_kuadrat:{
    nama:"Fungsi Kuadrat",kelas:10,
    soal:[
      {soal:"f(x) = x²-5x+6. Akar: x₁+x₂ = ?",jawaban:"5",diff:"mudah"},
      {soal:"f(x) = x²-5x+6. Akar: x₁×x₂ = ?",jawaban:"6",diff:"mudah"},
      {soal:"x²-4=0. Nilai x positif = ?",jawaban:"2",diff:"mudah"},
      {soal:"x²-5x+6=0. Salah satu akar = ?",jawaban:"2",diff:"mudah"},
      {soal:"x²-7x+12=0. Nilai x₁+x₂ = ?",jawaban:"7",diff:"mudah"},
      {soal:"f(x)=x²-4x+3. Titik puncak x = ?",jawaban:"2",diff:"sedang"},
      {soal:"f(x)=x²-4x+3. Nilai minimum f = ?",jawaban:"-1",diff:"sedang"},
      {soal:"Diskriminan x²-6x+9=0 adalah ?",jawaban:"0",diff:"sedang"},
      {soal:"2x²-8=0. Nilai x positif = ?",jawaban:"2",diff:"mudah"},
      {soal:"x²+3x-10=0. Akar positifnya = ?",jawaban:"2",diff:"sedang"},
      {soal:"f(x)=-(x-2)²+9. Nilai maksimum = ?",jawaban:"9",diff:"sedang"},
      {soal:"Parabola y=x²-2x-3 memotong sb-x di x=3 dan x=?",jawaban:"-1",diff:"sulit"},
      {soal:"x²-9=0. Nilai x₁×x₂ = ?",jawaban:"-9",diff:"sulit"},
    ]
  },
  komposisi_invers:{
    nama:"Komposisi & Fungsi Invers",kelas:11,
    soal:[
      {soal:"f(x)=2x+1, g(x)=x-3. (f∘g)(4) = ?",jawaban:"3",diff:"mudah"},
      {soal:"f(x)=x+2, g(x)=3x. (f∘g)(2) = ?",jawaban:"8",diff:"mudah"},
      {soal:"f(x)=2x-1. Nilai f⁻¹(5) = ?",jawaban:"3",diff:"mudah"},
      {soal:"f(x)=3x+6. Nilai f⁻¹(0) = ?",jawaban:"-2",diff:"mudah"},
      {soal:"f(x)=x²+1, g(x)=2x. (g∘f)(3) = ?",jawaban:"20",diff:"sedang"},
      {soal:"f(x)=2x, g(x)=x+5. (f∘g)(0) = ?",jawaban:"10",diff:"mudah"},
      {soal:"f(x)=x+3, g(x)=2x-1. (g∘f)(2) = ?",jawaban:"9",diff:"sedang"},
      {soal:"f(x)=4x-8. f⁻¹(x) saat x=0: hasilnya = ?",jawaban:"2",diff:"sedang"},
      {soal:"f(x)=3x+9, g(x)=x-1. (f∘g)(4) = ?",jawaban:"18",diff:"sedang"},
      {soal:"f(x)=(x+1)/2. Nilai f⁻¹(3) = ?",jawaban:"5",diff:"sedang"},
      {soal:"Jika (f∘g)(x)=6x-4 dan g(x)=2x, maka f(x)=3x+? Nilai konstanta = ?",jawaban:"-4",diff:"sulit"},
    ]
  },
  lingkaran:{
    nama:"Lingkaran (Busur & Juring)",kelas:11,
    soal:[
      {soal:"Keliling lingkaran jari-jari 7cm (π=22/7) = ?",jawaban:"44",diff:"mudah",gambar:`<svg viewBox="0 0 160 160" width="145" height="145" xmlns="http://www.w3.org/2000/svg"><circle cx="80" cy="80" r="58" fill="none" stroke="#60A5FA" stroke-width="3"/><line x1="80" y1="80" x2="138" y2="80" stroke="#FCD34D" stroke-width="2"/><text x="100" y="74" font-size="11" fill="#FCD34D" font-weight="bold">r=7</text><circle cx="80" cy="80" r="3" fill="#FCD34D"/><path d="M138,80 A58,58 0 0,1 122,118" fill="none" stroke="#F97316" stroke-width="3.5"/><text x="130" y="108" font-size="10" fill="#F97316" font-weight="bold">K=?</text></svg>`},
      {soal:"Luas lingkaran jari-jari 7cm (π=22/7) = ?",jawaban:"154",diff:"mudah"},
      {soal:"Panjang busur sudut 90° jari-jari 14cm (π=22/7) = ?",jawaban:"22",diff:"sedang",gambar:`<svg viewBox="0 0 160 160" width="150" height="150" xmlns="http://www.w3.org/2000/svg"><circle cx="80" cy="80" r="60" fill="none" stroke="#60A5FA" stroke-width="2.5"/><line x1="80" y1="80" x2="140" y2="80" stroke="#FCD34D" stroke-width="2"/><line x1="80" y1="80" x2="80" y2="20" stroke="#FCD34D" stroke-width="2"/><path d="M140,80 A60,60 0 0,0 80,20" fill="none" stroke="#F97316" stroke-width="3.5"/><text x="105" y="50" font-size="11" fill="#F97316" font-weight="bold">busur</text><text x="82" y="95" font-size="10" fill="#FCD34D">90°</text><text x="108" y="76" font-size="10" fill="#FCD34D">r=14</text><rect x="80" y="74" width="6" height="6" fill="none" stroke="#FCD34D" stroke-width="1.5"/></svg>`},
      {soal:"Luas juring 120° jari-jari 6cm (π=3,14) ≈ ?",jawaban:"37,68",diff:"sulit",gambar:`<svg viewBox="0 0 160 160" width="150" height="150" xmlns="http://www.w3.org/2000/svg"><circle cx="80" cy="80" r="60" fill="none" stroke="#60A5FA" stroke-width="2"/><path d="M80,80 L140,80 A60,60 0 0,0 50,28 Z" fill="rgba(249,115,22,0.25)" stroke="#F97316" stroke-width="2"/><line x1="80" y1="80" x2="140" y2="80" stroke="#FCD34D" stroke-width="2"/><line x1="80" y1="80" x2="50" y2="28" stroke="#FCD34D" stroke-width="2"/><path d="M100,80 A20,20 0 0,0 91,63" fill="none" stroke="#4ADE80" stroke-width="1.5"/><text x="99" y="72" font-size="10" fill="#4ADE80">120°</text><text x="82" y="100" font-size="10" fill="#FCD34D">r=6</text><text x="95" y="55" font-size="10" fill="#F97316" font-weight="bold">juring</text></svg>`},
      {soal:"Diameter lingkaran = 20cm. Jari-jarinya = ?",jawaban:"10",diff:"mudah"},
      {soal:"Luas lingkaran jari-jari 10cm (π=3,14) = ?",jawaban:"314",diff:"mudah",gambar:`<svg viewBox="0 0 160 160" width="145" height="145" xmlns="http://www.w3.org/2000/svg"><circle cx="80" cy="80" r="58" fill="rgba(59,130,246,0.12)" stroke="#60A5FA" stroke-width="2.5"/><line x1="80" y1="80" x2="138" y2="80" stroke="#FCD34D" stroke-width="2"/><text x="98" y="74" font-size="11" fill="#FCD34D" font-weight="bold">r=10</text><circle cx="80" cy="80" r="3" fill="#FCD34D"/><text x="58" y="86" font-size="12" fill="#4ADE80" font-weight="bold">L=?</text></svg>`},
      {soal:"Busur 60° dari lingkaran jari-jari 6cm (π=3,14) ≈ ?",jawaban:"6,28",diff:"sulit"},
      {soal:"Luas juring 120° jari-jari 6cm (π=3,14) ≈ ?",jawaban:"37,68",diff:"sulit"},
      {soal:"Keliling lingkaran diameter 14cm (π=22/7) = ?",jawaban:"44",diff:"mudah"},
      {soal:"Sudut pusat = 180°. Luas juring / luas lingkaran = ?",jawaban:"1/2",diff:"sedang"},
    ]
  },
  transformasi_geometri:{
    nama:"Transformasi Geometri",kelas:11,
    soal:[
      {soal:"Translasi T=(3,2). Bayangan titik (1,1): x' = ?",jawaban:"4",diff:"mudah"},
      {soal:"Translasi T=(3,2). Bayangan titik (1,1): y' = ?",jawaban:"3",diff:"mudah"},
      {soal:"Refleksi terhadap sb-x. Titik (3,-4): y' = ?",jawaban:"4",diff:"mudah",gambar:`<svg viewBox="0 0 160 150" width="160" height="150" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="75" x2="150" y2="75" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/><line x1="80" y1="10" x2="80" y2="145" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/><text x="152" y="79" font-size="9" fill="rgba(255,255,255,0.5)">x</text><text x="82" y="10" font-size="9" fill="rgba(255,255,255,0.5)">y</text><circle cx="110" cy="115" r="5" fill="#F97316"/><circle cx="110" cy="35" r="5" fill="#4ADE80"/><line x1="110" y1="115" x2="110" y2="35" stroke="rgba(255,255,255,0.25)" stroke-width="1.5" stroke-dasharray="4,3"/><text x="114" y="120" font-size="10" fill="#F97316">(3,−4)</text><text x="114" y="32" font-size="10" fill="#4ADE80">(3, y')</text><text x="82" y="72" font-size="9" fill="rgba(255,255,255,0.5)">sb-x</text></svg>`},
      {soal:"Rotasi 90° CCW. Titik (3,0): y' = ?",jawaban:"3",diff:"sedang",gambar:`<svg viewBox="0 0 160 150" width="160" height="150" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="75" x2="150" y2="75" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/><line x1="80" y1="10" x2="80" y2="145" stroke="rgba(255,255,255,0.4)" stroke-width="1.5"/><text x="152" y="79" font-size="9" fill="rgba(255,255,255,0.5)">x</text><text x="82" y="10" font-size="9" fill="rgba(255,255,255,0.5)">y</text><circle cx="140" cy="75" r="5" fill="#F97316"/><circle cx="80" cy="15" r="5" fill="#4ADE80"/><path d="M 130,75 A 50,50 0 0,0 80,25" fill="none" stroke="#A5B4FC" stroke-width="1.8" stroke-dasharray="5,3" marker-end="url(#arc)"/><defs><marker id="arc" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L7,3 z" fill="#A5B4FC"/></marker></defs><text x="143" y="73" font-size="10" fill="#F97316">(3,0)</text><text x="84" y="13" font-size="10" fill="#4ADE80">(0,y')</text><text x="95" y="42" font-size="9" fill="#A5B4FC">90° CCW</text><text x="74" y="72" font-size="8" fill="rgba(255,255,255,0.4)">O</text></svg>`},
      {soal:"Dilatasi k=2, pusat O. Titik (3,4): x' = ?",jawaban:"6",diff:"mudah",gambar:`<svg viewBox="0 0 160 150" width="160" height="150" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="75" x2="150" y2="75" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><line x1="80" y1="10" x2="80" y2="145" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><text x="152" y="79" font-size="9" fill="rgba(255,255,255,0.45)">x</text><text x="82" y="10" font-size="9" fill="rgba(255,255,255,0.45)">y</text><circle cx="80" cy="75" r="3" fill="rgba(255,255,255,0.4)"/><circle cx="110" cy="47" r="5" fill="#F97316"/><circle cx="140" cy="19" r="5" fill="#4ADE80"/><line x1="80" y1="75" x2="140" y2="19" stroke="rgba(255,255,255,0.2)" stroke-width="1" stroke-dasharray="4,3"/><text x="113" y="44" font-size="10" fill="#F97316">(3,4)</text><text x="142" y="17" font-size="10" fill="#4ADE80">(x',?)</text><text x="82" y="73" font-size="8" fill="rgba(255,255,255,0.4)">O</text><text x="88" y="60" font-size="9" fill="#A5B4FC">k=2</text></svg>`},
      {soal:"Dilatasi k=3, pusat O. Titik (2,5): y' = ?",jawaban:"15",diff:"mudah"},
      {soal:"Refleksi terhadap y=x. Titik (2,5): x' = ?",jawaban:"5",diff:"sedang",gambar:`<svg viewBox="0 0 160 150" width="160" height="150" xmlns="http://www.w3.org/2000/svg"><line x1="10" y1="140" x2="150" y2="140" stroke="rgba(255,255,255,0.0)" stroke-width="0"/><line x1="10" y1="75" x2="150" y2="75" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><line x1="80" y1="10" x2="80" y2="145" stroke="rgba(255,255,255,0.35)" stroke-width="1.5"/><line x1="10" y1="145" x2="145" y2="10" stroke="#A5B4FC" stroke-width="1.5" stroke-dasharray="5,3"/><text x="130" y="15" font-size="9" fill="#A5B4FC">y=x</text><circle cx="116" cy="25" r="5" fill="#F97316"/><circle cx="50" cy="43" r="5" fill="#4ADE80"/><line x1="116" y1="25" x2="50" y2="43" stroke="rgba(255,255,255,0.2)" stroke-width="1.5" stroke-dasharray="3,3"/><text x="119" y="23" font-size="10" fill="#F97316">(2,5)</text><text x="18" y="41" font-size="10" fill="#4ADE80">(x',2)</text></svg>`},
      {soal:"Rotasi 180° pusat O. Titik (3,4): x' = ?",jawaban:"-3",diff:"sedang"},
      {soal:"Dilatasi k=-1, pusat O. Titik (4,-2): y' = ?",jawaban:"2",diff:"sedang"},
      {soal:"Translasi T=(-2,4). Titik (5,-1): y' = ?",jawaban:"3",diff:"mudah"},
    ]
  },
  statistika_bivariat:{
    nama:"Statistika (Data Bivariat)",kelas:11,
    soal:[
      {soal:"Data: 5,6,7,8,9. Mean = ?",jawaban:"7",diff:"mudah"},
      {soal:"Data: 10,20,30,40,50. Median = ?",jawaban:"30",diff:"mudah"},
      {soal:"Data: 2,2,3,4,4,4,5. Modus = ?",jawaban:"4",diff:"mudah"},
      {soal:"Variansi data: 2,4,6. Mean=4. Variansi = ?",jawaban:"2,67",diff:"sulit"},
      {soal:"Korelasi sempurna positif, nilai r = ?",jawaban:"1",diff:"mudah"},
      {soal:"Korelasi tidak ada, nilai r = ?",jawaban:"0",diff:"mudah"},
      {soal:"Data: 1,3,5,7. Range = ?",jawaban:"6",diff:"mudah"},
      {soal:"Data: 4,6,8,10,12. Simpangan rata-rata dari mean=8, nilai |4-8| = ?",jawaban:"4",diff:"sedang"},
      {soal:"Data: 3,5,7,9,11. Q2 (median) = ?",jawaban:"7",diff:"mudah"},
      {soal:"Data: 2,4,6,8,10,12. Q1 = ?",jawaban:"4",diff:"sedang"},
      {soal:"Standar deviasi jika variansi = 9 adalah ?",jawaban:"3",diff:"sedang"},
    ]
  },
  bunga_anuitas:{
    nama:"Bunga & Anuitas",kelas:11,
    soal:[
      {soal:"Modal Rp1.000.000, bunga tunggal 10%/tahun, 1 tahun. Bunga = Rp?",jawaban:"100000",diff:"mudah"},
      {soal:"Modal Rp500.000, bunga 6%/tahun, 2 tahun (bunga tunggal). Bunga = Rp?",jawaban:"60000",diff:"mudah"},
      {soal:"Modal Rp2.000.000, bunga 5%/tahun, 1 tahun. Nilai akhir = Rp?",jawaban:"2100000",diff:"mudah"},
      {soal:"Bunga tunggal: P=1000000, r=12%, t=6 bulan. Bunga = Rp?",jawaban:"60000",diff:"sedang"},
      {soal:"Modal Rp1.000.000, bunga majemuk 10%/tahun, 1 tahun. Nilai akhir = Rp?",jawaban:"1100000",diff:"mudah"},
      {soal:"Anuitas = Rp500.000/bulan selama 12 bulan. Total = Rp?",jawaban:"6000000",diff:"mudah"},
      {soal:"Bunga 2% per bulan. Modal Rp1.000.000 setelah 1 bulan = Rp?",jawaban:"1020000",diff:"sedang"},
      {soal:"Bunga efektif tahunan jika 6%/tahun dibayar semesteran ≈ ?",jawaban:"6,09",diff:"sulit"},
    ]
  },
  transformasi_fungsi:{
    nama:"Transformasi Fungsi",kelas:12,
    soal:[
      {soal:"f(x)=x². Grafik f(x)+3 bergeser ke arah ?",jawaban:"atas",diff:"mudah"},
      {soal:"f(x)=x². f(x)-5 bergeser berapa satuan ke bawah?",jawaban:"5",diff:"mudah"},
      {soal:"f(x)=x². f(x+2) bergeser ke arah ?",jawaban:"kiri",diff:"mudah"},
      {soal:"f(x)=x². f(x-3) bergeser 3 satuan ke arah ?",jawaban:"kanan",diff:"mudah"},
      {soal:"f(x)=x². Nilai f(2)+1 = ?",jawaban:"5",diff:"mudah"},
      {soal:"f(x)=|x|. f(x-2)+3 di x=5: nilai = ?",jawaban:"6",diff:"sedang"},
      {soal:"f(x)=2x. Dilatasi vertikal k=3: g(x)=3f(x). g(2) = ?",jawaban:"12",diff:"sedang"},
      {soal:"f(x)=x²-1. Bayangan titik puncak setelah geser atas 4: y puncak = ?",jawaban:"3",diff:"sedang"},
      {soal:"f(x)=sin x. f(x+π/2) sama dengan fungsi ?",jawaban:"cos x",diff:"sulit"},
      {soal:"f(x)=x². Pencerminan terhadap sb-x: g(x)=? Nilai g(3) = ?",jawaban:"-9",diff:"sulit"},
    ]
  },
  turunan_lanjut:{
    nama:"Turunan Fungsi",kelas:12,
    soal:[
      {soal:"Turunan f(x) = x³ = ?",jawaban:"3x²",tipe:"mc",diff:"mudah"},
      {soal:"f'(x) jika f(x) = 5x² = ?",jawaban:"10x",tipe:"mc",diff:"mudah"},
      {soal:"Turunan f(x) = 4x + 7 = ?",jawaban:"4",diff:"mudah"},
      {soal:"f'(x) jika f(x) = x⁴ - 3x² + 2 = ?",jawaban:"4x³-6x",tipe:"mc",diff:"sedang"},
      {soal:"Jika f(x) = 2x³ + x², maka f'(2) = ?",jawaban:"28",diff:"sedang"},
      {soal:"Turunan sin(x) = ?",jawaban:"cos(x)",tipe:"mc",diff:"sedang"},
      {soal:"Turunan cos(x) = ?",jawaban:"-sin(x)",tipe:"mc",diff:"sedang"},
      {soal:"f(x)=(x+2)(x-3). Nilai f'(0) = ?",jawaban:"-1",diff:"sedang"},
      {soal:"f(x)=x²-4x+3, nilai x saat f'(x)=0 = ?",jawaban:"2",diff:"sedang"},
      {soal:"Turunan f(x) = 6x⁵ = ?",jawaban:"30x⁴",tipe:"mc",diff:"mudah"},
      {soal:"f(x) = x³ - 6x² + 9x. f'(x) = 0 saat x = 1 atau x = ?",jawaban:"3",diff:"sulit"},
      {soal:"Turunan f(x)=e^x = ?",jawaban:"e^x",diff:"sedang"},
      {soal:"Turunan f(x) = ln(x) = ?",jawaban:"1/x",diff:"sedang"},
      {soal:"Jika f(x) = 3x² - 2x, maka f'(1) = ?",jawaban:"4",diff:"sedang"},
    ]
  },
  integral_tentu:{
    nama:"Integral Tentu",kelas:12,
    soal:[
      {soal:"∫ 2x dx = ?",jawaban:"x²+C",tipe:"mc",diff:"mudah"},
      {soal:"∫ 3x² dx = ?",jawaban:"x³+C",tipe:"mc",diff:"mudah"},
      {soal:"∫₀² 2x dx = ?",jawaban:"4",diff:"mudah"},
      {soal:"∫₁³ (2x+1) dx = ?",jawaban:"12",diff:"sedang"},
      {soal:"∫ 4x³ dx = ?",jawaban:"x⁴+C",tipe:"mc",diff:"mudah"},
      {soal:"∫₀¹ x² dx = ?",jawaban:"1/3",diff:"sedang"},
      {soal:"∫ 6x² dx = ?",jawaban:"2x³+C",tipe:"mc",diff:"sedang"},
      {soal:"∫₀² (4x³+2x) dx = ?",jawaban:"20",diff:"sulit"},
      {soal:"∫ 5 dx = ?",jawaban:"5x+C",tipe:"mc",diff:"mudah"},
      {soal:"∫₁² 3x² dx = ?",jawaban:"7",diff:"sedang"},
      {soal:"∫ sin x dx = ?",jawaban:"-cos(x)+C",tipe:"mc",diff:"sedang"},
      {soal:"∫ cos x dx = ?",jawaban:"sin(x)+C",tipe:"mc",diff:"sedang"},
      {soal:"∫₀^π sin x dx = ?",jawaban:"2",diff:"sedang"},
      {soal:"∫ e^x dx = ?",jawaban:"e^x+C",tipe:"mc",diff:"mudah"},
      {soal:"∫ 1/x dx = ?",jawaban:"ln|x|+C",tipe:"mc",diff:"sedang"},
      {soal:"∫₁^e (1/x) dx = ?",jawaban:"1",diff:"sedang"},
      {soal:"Luas daerah y=x² antara x=0 dan x=3 = ?",jawaban:"9",diff:"sulit"},
      {soal:"∫₀² x³ dx = ?",jawaban:"4",diff:"sedang"},
    ]
  },
  permutasi_kombinasi:{
    nama:"Permutasi & Kombinasi",kelas:12,
    soal:[
      {soal:"Nilai 5! = ?",jawaban:"120",diff:"mudah"},
      {soal:"Nilai 4! = ?",jawaban:"24",diff:"mudah"},
      {soal:"P(5,3) = ? (permutasi)",jawaban:"60",diff:"sedang"},
      {soal:"C(5,2) = ? (kombinasi)",jawaban:"10",diff:"sedang"},
      {soal:"C(6,3) = ?",jawaban:"20",diff:"sedang"},
      {soal:"P(4,2) = ?",jawaban:"12",diff:"mudah"},
      {soal:"6! / 4! = ?",jawaban:"30",diff:"sedang"},
      {soal:"C(10,1) = ?",jawaban:"10",diff:"mudah"},
      {soal:"Berapa cara memilih 3 dari 8 orang? C(8,3) = ?",jawaban:"56",diff:"sedang"},
      {soal:"P(6,2) = ?",jawaban:"30",diff:"sedang"},
      {soal:"C(7,7) = ?",jawaban:"1",diff:"mudah"},
      {soal:"Berapa anagram kata 'ADA'? (3!/2!) = ?",jawaban:"3",diff:"sulit"},
      {soal:"Dadu dilempar. Peluang muncul angka 3 = ?",jawaban:"1/6",diff:"mudah"},
      {soal:"Koin dilempar 1x. Peluang muncul angka = ?",jawaban:"1/2",diff:"mudah"},
      {soal:"Dari 52 kartu remi, peluang ambil kartu as = ?",jawaban:"1/13",diff:"sedang"},
      {soal:"Peluang angka genap dari dadu = ?",jawaban:"1/2",diff:"mudah"},
      {soal:"Dari 10 bola (4 merah, 6 biru), peluang bola merah = ?",jawaban:"2/5",diff:"sedang"},
    ]
  },
  geometri_analitik:{
    nama:"Geometri Analitik",kelas:12,
    soal:[
      {soal:"Jarak antara (0,0) dan (3,4) = ?",jawaban:"5",diff:"mudah",gambar:`<svg viewBox="0 0 160 140" width="160" height="140" xmlns="http://www.w3.org/2000/svg"><line x1="20" y1="110" x2="150" y2="110" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><line x1="20" y1="10" x2="20" y2="120" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><text x="153" y="114" font-size="10" fill="rgba(255,255,255,0.5)">x</text><text x="22" y="10" font-size="10" fill="rgba(255,255,255,0.5)">y</text><line x1="20" y1="110" x2="110" y2="110" stroke="rgba(252,211,77,0.5)" stroke-width="1.5" stroke-dasharray="4,3"/><line x1="110" y1="110" x2="110" y2="30" stroke="rgba(252,211,77,0.5)" stroke-width="1.5" stroke-dasharray="4,3"/><line x1="20" y1="110" x2="110" y2="30" stroke="#F97316" stroke-width="2.5"/><circle cx="20" cy="110" r="4" fill="#4ADE80"/><circle cx="110" cy="30" r="4" fill="#4ADE80"/><text x="4" y="118" font-size="10" fill="#4ADE80">(0,0)</text><text x="114" y="28" font-size="10" fill="#4ADE80">(3,4)</text><text x="52" y="65" font-size="11" fill="#F97316" font-weight="bold">d = ?</text><text x="64" y="118" font-size="9" fill="#FCD34D">3</text><text x="114" y="74" font-size="9" fill="#FCD34D">4</text></svg>`},
      {soal:"Titik tengah antara (2,4) dan (8,10): x = ?",jawaban:"5",diff:"mudah",gambar:`<svg viewBox="0 0 160 140" width="160" height="140" xmlns="http://www.w3.org/2000/svg"><line x1="15" y1="115" x2="150" y2="115" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><line x1="15" y1="10" x2="15" y2="120" stroke="rgba(255,255,255,0.3)" stroke-width="1.5"/><text x="153" y="119" font-size="10" fill="rgba(255,255,255,0.5)">x</text><text x="17" y="10" font-size="10" fill="rgba(255,255,255,0.5)">y</text><line x1="35" y1="91" x2="95" y2="31" stroke="#60A5FA" stroke-width="2"/><circle cx="35" cy="91" r="4" fill="#4ADE80"/><circle cx="95" cy="31" r="4" fill="#4ADE80"/><circle cx="65" cy="61" r="5" fill="#F97316"/><line x1="65" y1="56" x2="65" y2="115" stroke="rgba(249,115,22,0.4)" stroke-width="1" stroke-dasharray="3,3"/><text x="20" y="95" font-size="10" fill="#4ADE80">(2,4)</text><text x="98" y="30" font-size="10" fill="#4ADE80">(8,10)</text><text x="68" y="58" font-size="10" fill="#F97316" font-weight="bold">M</text><text x="59" y="127" font-size="9" fill="#F97316">x=?</text></svg>`},
      {soal:"Gradien garis y=3x-5 = ?",jawaban:"3",diff:"mudah"},
      {soal:"Garis melalui (0,2) bergradien 3: y saat x=1 = ?",jawaban:"5",diff:"mudah"},
      {soal:"Persamaan lingkaran pusat O, r=5: x²+y²= ?",jawaban:"25",diff:"mudah"},
      {soal:"Gradien garis melalui (1,2) dan (3,8) = ?",jawaban:"3",diff:"sedang"},
      {soal:"Garis y=2x+3 dan y=2x-1. Keduanya ? (sejajar/berpotongan)",jawaban:"sejajar",diff:"sedang"},
      {soal:"Persamaan lingkaran pusat (1,2) jari-jari 3: nilai r² = ?",jawaban:"9",diff:"mudah"},
      {soal:"Jarak titik (3,0) ke garis y-axis (x=0) = ?",jawaban:"3",diff:"mudah"},
      {soal:"Titik (5,0), (0,5), (0,0) membentuk segitiga. Luasnya = ?",jawaban:"12,5",diff:"sulit"},
      {soal:"Dua garis saling tegak lurus jika m₁×m₂ = ?",jawaban:"-1",diff:"sedang"},
    ]
  }
};
SOAL.campuran={
  nama:"Campuran",kelas:0,
  soal:[
    // Kelas 10
    ...SOAL.logaritma.soal,
    ...SOAL.vektor.soal,
    ...SOAL.aritmatika.soal,
    ...SOAL.trigonometri.soal,
    ...SOAL.spldv.soal,
    ...SOAL.fungsi_kuadrat.soal,
    // Kelas 11
    ...SOAL.komposisi_invers.soal,
    ...SOAL.lingkaran.soal,
    ...SOAL.matriks.soal,
    ...SOAL.transformasi_geometri.soal,
    ...SOAL.statistika_bivariat.soal,
    ...SOAL.bunga_anuitas.soal,
    // Kelas 12
    ...SOAL.transformasi_fungsi.soal,
    ...SOAL.turunan_lanjut.soal,
    ...SOAL.integral_tentu.soal,
    ...SOAL.peluang.soal,
    ...SOAL.geometri_analitik.soal,
  ]
};

// ╔══════════════════════════════════════════════════════╗
// ║              DECK                                   ║
// ╚══════════════════════════════════════════════════════╝
const COLORS=['red','blue','green','yellow'];
const SPECIAL=['skip','reverse','draw2'];
const SPECIAL_DISP={skip:'⊘',reverse:'⟲',draw2:'+2'};
const SPECIAL_LABEL={skip:'Lewati',reverse:'Balik Arah',draw2:'Ambil 2',wild:'Ganti Warna'};

function buatDeck(){
  const d=[];
  COLORS.forEach(c=>{
    d.push({color:c,type:'number',value:0,display:'0'});
    for(let n=1;n<=9;n++){
      d.push({color:c,type:'number',value:n,display:String(n)});
      d.push({color:c,type:'number',value:n,display:String(n)});
    }
    SPECIAL.forEach(s=>{
      d.push({color:c,type:s,value:20,display:SPECIAL_DISP[s]});
      d.push({color:c,type:s,value:20,display:SPECIAL_DISP[s]});
    });
  });
  for(let i=0;i<4;i++) d.push({color:'black',type:'wild',value:50,display:'★'});
  return d;
}

function kocok(a){
  const arr=[...a];
  for(let i=arr.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
  return arr;
}

// ╔══════════════════════════════════════════════════════╗
// ║              SETUP UI                               ║
// ╚══════════════════════════════════════════════════════╝
let playerCount=4;
let cardCount=7;

const AVATARS=[
  {bg:'#EF4444',text:'#fff'},{bg:'#3B82F6',text:'#fff'},{bg:'#22C55E',text:'#fff'},
  {bg:'#EAB308',text:'#1a1000'},{bg:'#8B5CF6',text:'#fff'},{bg:'#EC4899',text:'#fff'},
  {bg:'#F97316',text:'#fff'}
];

function setPlayerCount(n){
  playerCount=n;
  document.querySelectorAll('#count-buttons .count-btn').forEach(b=>{
    b.classList.toggle('active', parseInt(b.textContent)==n);
  });
  buildPlayerInputs();
  // Refresh card count hint sesuai jumlah pemain baru
  const cardInput=document.getElementById('card-count-input');
  if(cardInput) validateCardCount(cardInput);
}

function validateCardCount(input){
  const val=parseInt(input.value)||0;
  const totalDeck=108;
  const maxPerPlayer=Math.floor((totalDeck-1)/playerCount);
  const hint=document.getElementById('card-count-hint');
  if(!input.value||val<1){
    hint.textContent='⚠️ Masukkan angka minimal 1';
    hint.style.color='#F87171';
  } else if(val>maxPerPlayer){
    hint.textContent='⚠️ Terlalu banyak! Maksimal '+maxPerPlayer+' kartu untuk '+playerCount+' pemain';
    hint.style.color='#F87171';
  } else if(val===7){
    hint.textContent='✔ Standar UNO = 7 kartu';
    hint.style.color='#A5B4FC';
  } else if(val<5){
    hint.textContent='💡 Permainan lebih cepat';
    hint.style.color='#4ADE80';
  } else if(val>10){
    hint.textContent='💡 Permainan lebih panjang dan menantang!';
    hint.style.color='#FCD34D';
  } else {
    hint.textContent='✔ Siap! '+val+' kartu per pemain';
    hint.style.color='#4ADE80';
  }
  cardCount=val;
}

let selectedGameMode='kartu_habis'; // 'kartu_habis' | 'batas_soal'

function setGameMode(mode){
  selectedGameMode=mode;
  const btnKartu=document.getElementById('mode-btn-kartu');
  const btnSoal=document.getElementById('mode-btn-soal');
  const batasWrap=document.getElementById('batas-soal-input-wrap');
  if(mode==='kartu_habis'){
    btnKartu.style.borderColor='rgba(249,115,22,.7)';
    btnKartu.style.background='rgba(249,115,22,.15)';
    btnSoal.style.borderColor='rgba(255,255,255,.18)';
    btnSoal.style.background='rgba(255,255,255,.06)';
    if(batasWrap) batasWrap.style.display='none';
  } else {
    btnSoal.style.borderColor='rgba(99,102,241,.8)';
    btnSoal.style.background='rgba(99,102,241,.18)';
    btnKartu.style.borderColor='rgba(255,255,255,.18)';
    btnKartu.style.background='rgba(255,255,255,.06)';
    if(batasWrap) batasWrap.style.display='block';
  }
}

function buildPlayerInputs(){
  const grid=document.getElementById('players-grid');
  grid.innerHTML='';
  for(let i=1;i<=playerCount;i++){
    const div=document.createElement('div');
    div.className='input-group';div.style.maxWidth='100%';
    div.innerHTML=`<label>Pemain ${i}</label><input type="text" id="name${i}" placeholder="Nama pemain ${i}..." maxlength="14">`;
    grid.appendChild(div);
  }
}
buildPlayerInputs();

// ╔══════════════════════════════════════════════════════╗
// ║              STATE                                  ║
// ╚══════════════════════════════════════════════════════╝
let G={};
let timerID=null, timerSisa=30;

// ╔══════════════════════════════════════════════════════╗
// ║              START GAME                             ║
// ╚══════════════════════════════════════════════════════╝
function startGame(){
  // Baca & validasi jumlah kartu dari input
  const cardInput=document.getElementById('card-count-input');
  if(cardInput){
    const val=parseInt(cardInput.value)||7;
    const totalDeck=108;
    const maxPerPlayer=Math.floor((totalDeck-1)/playerCount);
    if(val<1||val>maxPerPlayer){
      showToast('⚠️ Jumlah kartu tidak valid! Maks '+maxPerPlayer+' untuk '+playerCount+' pemain','error');
      return;
    }
    cardCount=val;
  }
  playDeal();
  stopTimer();
  const names=[];
  for(let i=1;i<=playerCount;i++){
    const v=document.getElementById('name'+i)?.value.trim()||`Pemain ${i}`;
    names.push(v);
  }
  const level=document.getElementById('level')?.value||'campuran';
  let deck=kocok(buatDeck());

  const players=names.map((name,i)=>({
    name,
    hand:deck.splice(0,cardCount),
    mathUno:false,
    avatar:AVATARS[i],
    score:0,
    streak:0,
    benar:0,
    salah:0,
    totalWaktu:0,
    soalDijawab:0,    // untuk Mode Batas Soal
    selesai:false      // sudah mencapai batas soal
  }));

  let first;
  do{first=deck.shift();}while(first.type!=='number');

  // Baca batas soal jika mode batas soal
  let batasSoal=8;
  if(selectedGameMode==='batas_soal'){
    const bInput=document.getElementById('batas-soal-input');
    batasSoal=Math.max(1,parseInt(bInput?.value)||8);
  }

  G={
    players,deck,discard:[first],
    cur:0,dir:1,level,
    fase:'pilih',
    pidx:null,pkartu:null,psoal:null,wildColor:null,
    pilihanMC:null,
    roundStart:Date.now(),
    gameMode:selectedGameMode,
    batasSoal
  };

  // Inisialisasi pool soal — dikocok, tidak ada duplikat dalam satu putaran
  initSoalPool(level);

  showScreen('screen-game');
  render();
  showPasser(G.players[0].name);
}

// ╔══════════════════════════════════════════════════════╗
// ║              PASS DEVICE                            ║
// ╚══════════════════════════════════════════════════════╝
function showPasser(name){
  const p=G.players[G.cur];
  let passLabel='Giliran: '+name;
  if(G.gameMode==='batas_soal'){
    if(p.selesai){
      passLabel='Giliran: '+name+' (Selesai ✅)';
    } else {
      passLabel=`Giliran: ${name} — Soal ${p.soalDijawab}/${G.batasSoal}`;
    }
  }
  document.getElementById('pass-name').textContent=passLabel;
  const pci=document.getElementById('pass-color-info');
  if(G.wildColor&&pci){
    const cn={red:'🔴 MERAH',blue:'🔵 BIRU',green:'🟢 HIJAU',yellow:'🟡 KUNING'};
    const cb={red:'rgba(239,68,68,.25)',blue:'rgba(59,130,246,.25)',green:'rgba(34,197,94,.25)',yellow:'rgba(234,179,8,.25)'};
    const cbr={red:'rgba(239,68,68,.7)',blue:'rgba(59,130,246,.7)',green:'rgba(34,197,94,.7)',yellow:'rgba(234,179,8,.7)'};
    pci.innerHTML='🎨 Warna aktif sekarang:<br><strong style="font-size:1.5rem">'+cn[G.wildColor]+'</strong><br><span style="font-size:.82rem;color:#A5B4FC">Pemain sebelumnya memilih warna ini dengan kartu Wild</span>';
    pci.style.display='block';
    pci.style.background=cb[G.wildColor];
    pci.style.border='2px solid '+cbr[G.wildColor];
  } else if(pci){
    pci.style.display='none';
  }
  document.getElementById('pass-overlay').classList.add('active');
}
function hidePasser(){
  document.getElementById('pass-overlay').classList.remove('active');
  render();
}

// ╔══════════════════════════════════════════════════════╗
// ║              NEXT TURN                              ║
// ╚══════════════════════════════════════════════════════╝
function nextTurn(skip=false){
  stopTimer();
  closeSoalOverlay();
  const n=G.players.length;
  G.cur=skip
    ?(G.cur+G.dir*2+n*10)%n
    :(G.cur+G.dir+n*10)%n;
  G.fase='pilih';G.pidx=null;G.pkartu=null;G.psoal=null;G.pilihanMC=null;/* wildColor sengaja TIDAK direset agar warna Wild aktif untuk giliran berikutnya */

  // Mode Batas Soal: lewati pemain yang sudah selesai
  if(G.gameMode==='batas_soal'&&G.players){
    const n2=G.players.length;
    let safetyCounter=0;
    while(G.players[G.cur].selesai && safetyCounter<n2){
      G.cur=(G.cur+G.dir+n2*10)%n2;
      safetyCounter++;
    }
    // Jika semua pemain selesai, tampilkan hasil akhir
    if(G.players.every(p=>p.selesai)){
      showWinBatasSoal();
      return;
    }
  }

  showPasser(G.players[G.cur].name);
}

// ╔══════════════════════════════════════════════════════╗
// ║              RENDER                                 ║
// ╚══════════════════════════════════════════════════════╝
function render(){
  const cur=G.cur;
  const top=G.discard[G.discard.length-1];
  document.getElementById('turn-label').textContent='🎯 '+G.players[cur].name;
  document.getElementById('player-name-label').textContent='🃏 Kartu '+G.players[cur].name;
  document.getElementById('deck-count').textContent=G.deck.length+' kartu';
  document.getElementById('direction-badge').innerHTML=G.dir===1?'▶ Searah':'◀ Berlawanan';

  // Update active color badge
  const acb=document.getElementById('active-color-badge');
  const acn=document.getElementById('active-color-name');
  if(G.wildColor&&acb&&acn){
    const cn={red:'🔴 MERAH',blue:'🔵 BIRU',green:'🟢 HIJAU',yellow:'🟡 KUNING'};
    const cb={red:'rgba(239,68,68,.18)',blue:'rgba(59,130,246,.18)',green:'rgba(34,197,94,.18)',yellow:'rgba(234,179,8,.18)'};
    const cbr={red:'rgba(239,68,68,.6)',blue:'rgba(59,130,246,.6)',green:'rgba(34,197,94,.6)',yellow:'rgba(234,179,8,.6)'};
    acb.style.display='inline-flex';
    acb.style.background=cb[G.wildColor];
    acb.style.borderColor=cbr[G.wildColor];
    acn.textContent=cn[G.wildColor];
  } else if(acb){
    acb.style.display='none';
  }

  if(G.fase==='pilih'){
    // Mode Batas Soal — tampilkan progress soal
    if(G.gameMode==='batas_soal'){
      const p=G.players[cur];
      if(p.selesai){
        document.getElementById('info-box').textContent=`✅ ${p.name} sudah selesai (${p.soalDijawab}/${G.batasSoal} soal) — menunggu pemain lain...`;
      } else {
        document.getElementById('info-box').textContent=`Giliran ${p.name} — Soal ${p.soalDijawab}/${G.batasSoal} • Pilih kartu untuk lanjut`;
      }
    } else {
      const infoTxt=G.wildColor
        ? `Giliran ${G.players[cur].name} — warna aktif: ${({red:'MERAH',blue:'BIRU',green:'HIJAU',yellow:'KUNING'})[G.wildColor]} (dari Wild)`
        : `Giliran ${G.players[cur].name} — pilih kartu atau tekan deck untuk ambil kartu`;
      document.getElementById('info-box').textContent=infoTxt;
    }
  }

  renderOpponents();
  renderScoreboard();
  const topCardHTML=kartuHTML(top,false);
  document.getElementById('top-card-display').innerHTML=topCardHTML;
  const slot=document.getElementById('discard-slot');
  if(slot) slot.classList.toggle('has-card', !!top);
  const handEl=document.getElementById('player-hand');
  handEl.innerHTML='';
  // Mode Batas Soal: jika pemain sudah selesai, semua kartu tidak aktif
  const pemainSelesai=G.gameMode==='batas_soal'&&G.players[cur].selesai;
  G.players[cur].hand.forEach((k,i)=>{
    const el=document.createElement('div');
    el.innerHTML=kartuHTML(k, G.fase==='pilih'&&!pemainSelesai, i, pemainSelesai, false);
    if(el.firstChild) handEl.appendChild(el.firstChild);
  });
  // Bersihkan pesan lama sebelum menambah yang baru
  const handArea=document.getElementById('player-hand').parentElement;
  const oldMsg=handArea.querySelector('.selesai-msg');
  if(oldMsg) oldMsg.remove();
  if(pemainSelesai){
    handArea.style.position='relative';
    const msg=document.createElement('div');
    msg.className='selesai-msg';
    msg.style.cssText='position:absolute;top:8px;left:50%;transform:translateX(-50%);background:rgba(99,102,241,.9);color:#fff;padding:6px 18px;border-radius:50px;font-size:.78rem;font-weight:800;white-space:nowrap;z-index:10;border:1.5px solid rgba(139,92,246,.8);backdrop-filter:blur(6px);pointer-events:none;';
    msg.textContent=`⏳ Soal selesai! Menunggu pemain lain… (${G.players[cur].soalDijawab}/${G.batasSoal})`;
    handArea.appendChild(msg);
  }
  const mb=document.getElementById('mathuno-btn');
  const ub=document.getElementById('unogame-btn');
  mb.className='mathuno-btn'+(G.players[cur].hand.length===1&&G.fase==='pilih'?' show':'');
  ub.className='unogame-btn'+(G.players[cur].hand.length===0?' show':'');
}

function renderOpponents(){
  const cur=G.cur;
  const grid=document.getElementById('opponents-grid');
  grid.innerHTML='';
  G.players.forEach((p,i)=>{
    if(i===cur) return;
    const div=document.createElement('div');
    div.className='opponent-card';
    const av=p.avatar;
    const initials=p.name.slice(0,2).toUpperCase();

    // Tumpukan kartu: setiap kartu di-offset 10px ke kanan, z-index makin tinggi
    const show=Math.min(p.hand.length,10);
    const offset=10; // px antar kartu
    const stackWidth=show>0?(30+(show-1)*offset)+'px':'0px';
    let miniCards='';
    for(let c=0;c<show;c++){
      miniCards+=`<div class="card card-back-real card-back-mini" style="left:${c*offset}px;z-index:${c+1};display:flex;align-items:center;justify-content:center;">
        <svg viewBox="0 0 30 46" xmlns="http://www.w3.org/2000/svg" style="width:26px;height:40px;display:block;">
          <defs>
            <linearGradient id="mk-oval-${c}" x1="0.2" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stop-color="#FF2222"/>
              <stop offset="100%" stop-color="#880000"/>
            </linearGradient>
            <linearGradient id="mk-yellow-${c}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#FFE500"/>
              <stop offset="100%" stop-color="#CC7A00"/>
            </linearGradient>
          </defs>
          <!-- Black background fill -->
          <rect x="0" y="0" width="30" height="46" rx="5" ry="5" fill="#111111"/>
          <!-- Red oval rotated like real UNO -->
          <ellipse cx="15" cy="23" rx="10" ry="16" fill="url(#mk-oval-${c})" transform="rotate(-25,15,23)"/>
          <ellipse cx="15" cy="23" rx="10" ry="16" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="0.8" transform="rotate(-25,15,23)"/>
          <!-- MathUNO text — shadow offset, miring mengikuti oval merah (-25deg) -->
          <text x="16" y="25" text-anchor="middle"
                font-family="'Fredoka One',Arial Black,sans-serif"
                font-size="7.2" font-weight="900" letter-spacing="-0.1"
                fill="#996600" opacity="0.7"
                transform="rotate(-25,15,23)">MathUNO</text>
          <!-- Black outer outline -->
          <text x="15" y="24" text-anchor="middle"
                font-family="'Fredoka One',Arial Black,sans-serif"
                font-size="7.2" font-weight="900" letter-spacing="-0.1"
                fill="none" stroke="#000000" stroke-width="2.5"
                stroke-linejoin="round" paint-order="stroke"
                transform="rotate(-25,15,23)">MathUNO</text>
          <!-- White inner outline -->
          <text x="15" y="24" text-anchor="middle"
                font-family="'Fredoka One',Arial Black,sans-serif"
                font-size="7.2" font-weight="900" letter-spacing="-0.1"
                fill="none" stroke="#FFFFFF" stroke-width="1.2"
                stroke-linejoin="round" paint-order="stroke"
                transform="rotate(-25,15,23)">MathUNO</text>
          <!-- Yellow fill -->
          <text x="15" y="24" text-anchor="middle"
                font-family="'Fredoka One',Arial Black,sans-serif"
                font-size="7.2" font-weight="900" letter-spacing="-0.1"
                fill="url(#mk-yellow-${c})"
                transform="rotate(-25,15,23)">MathUNO</text>
        </svg>
      </div>`;
    }

    const soalInfo=G.gameMode==='batas_soal'
      ? `${p.soalDijawab||0}/${G.batasSoal} soal${p.selesai?' ✅':''}`
      : `${p.hand.length} kartu`;
    div.innerHTML=`
      <div class="opp-avatar" style="background:${av.bg};color:${av.text}">${initials}</div>
      <div class="opp-info">
        <div class="opp-name">${p.name}${p.selesai&&G.gameMode==='batas_soal'?' 🏁':''}</div>
        <div class="opp-count">${soalInfo} • ${p.benar}✓ ${p.salah}✗</div>
        <div class="opp-mini-cards" style="width:${stackWidth};">${miniCards}</div>
      </div>`;
    grid.appendChild(div);
  });
}

function renderScoreboard(){
  const body=document.getElementById('live-score-body');
  if(!body) return;
  const isBatas=G.gameMode==='batas_soal';
  // Update judul papan skor sesuai mode
  const titleEl=document.getElementById('live-score-title');
  if(titleEl) titleEl.textContent=isBatas?`🎯 Progress Soal (${G.batasSoal} soal/pemain)`:'🏆 Papan Skor Live';
  // Mode Batas Soal: urutkan berdasarkan skor tertinggi
  // Mode Kartu Habis: urutkan berdasarkan skor tertinggi juga (live)
  const sorted=[...G.players].map((p,i)=>({...p,origIdx:i})).sort((a,b)=>b.score-a.score);
  const medals=['🥇','🥈','🥉'];
  body.innerHTML=sorted.map((p,rank)=>{
    const isCurrent=p.origIdx===G.cur;
    const acc=p.benar+p.salah>0?Math.round(p.benar/(p.benar+p.salah)*100):0;
    const streakTxt=p.streak>=2?`🔥×${p.streak}`:'';
    const rankLabel=medals[rank]||(rank+1)+'.';
    const isTop=rank===0;
    // Progress bar soal untuk Mode Batas Soal
    const progressHTML=isBatas?`
      <div style="margin-top:3px;background:rgba(255,255,255,.12);border-radius:50px;height:4px;width:100%;overflow:hidden;">
        <div style="height:100%;border-radius:50px;background:${p.selesai?'#4ADE80':'#F97316'};width:${Math.min(100,Math.round((p.soalDijawab||0)/G.batasSoal*100))}%;transition:width .4s;"></div>
      </div>
      <div style="font-size:.58rem;color:${p.selesai?'#4ADE80':'#A5B4FC'};margin-top:1px;">${p.selesai?'✅ Selesai':`📋 ${p.soalDijawab||0}/${G.batasSoal} soal`}</div>`:'';
    return `<div class="live-score-item${isCurrent?' is-current':''}">
      <span class="live-score-rank">${rankLabel}</span>
      <div class="live-score-avatar" style="background:${p.avatar.bg};color:${p.avatar.text}">${p.name.slice(0,2).toUpperCase()}</div>
      <div class="live-score-info">
        <div class="live-score-name${isCurrent?' is-current':''}">${p.name}${isCurrent?' ◀':''}</div>
        <div class="live-score-stats">
          <span>✓${p.benar} ✗${p.salah}</span>
          ${acc>0?`<span>${acc}%</span>`:''}
          ${streakTxt?`<span class="live-score-streak">${streakTxt}</span>`:''}
        </div>
        ${progressHTML}
      </div>
      <span class="live-score-pts${isTop?' top':''}">${p.score}</span>
    </div>`;
  }).join('');
}

let scoreboardCollapsed=false;
function toggleScoreboard(){
  scoreboardCollapsed=!scoreboardCollapsed;
  const body=document.getElementById('live-score-body');
  const btn=document.getElementById('score-toggle-btn');
  if(scoreboardCollapsed){body.classList.add('collapsed');btn.textContent='▼';}
  else{body.classList.remove('collapsed');btn.textContent='▲';}
}

// ╔══════════════════════════════════════════════════════╗
// ║              CARD HTML                              ║
// ╚══════════════════════════════════════════════════════╝
function wildCardHTML(colorClass,dc,sc,pc,onclick){
  // SVG oval 4-color seperti kartu Wild UNO asli
  // Oval diputar -30deg, dibagi 4 warna: merah(kiri-atas), biru(kanan-atas), kuning(kiri-bawah), hijau(kanan-bawah)
  const ovalSVG=`<svg viewBox="0 0 60 90" xmlns="http://www.w3.org/2000/svg" style="width:58px;height:88px;display:block;">
    <defs>
      <clipPath id="oval-clip">
        <ellipse cx="30" cy="45" rx="26" ry="40"/>
      </clipPath>
    </defs>
    <g transform="rotate(-25,30,45)">
      <!-- 4 kuadran warna -->
      <rect x="4" y="5" width="26" height="40" fill="#EF4444" clip-path="url(#oval-clip)"/>
      <rect x="30" y="5" width="26" height="40" fill="#2563EB" clip-path="url(#oval-clip)"/>
      <rect x="4" y="45" width="26" height="40" fill="#EAB308" clip-path="url(#oval-clip)"/>
      <rect x="30" y="45" width="26" height="40" fill="#16A34A" clip-path="url(#oval-clip)"/>
    </g>
    <!-- Border putih tipis -->
    <ellipse cx="30" cy="45" rx="26" ry="40" fill="none" stroke="rgba(255,255,255,0.7)" stroke-width="2"/>
  </svg>`;

  // Mini pie SVG untuk corner
  const miniPie=`<svg class="wild-pie" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="0" width="9" height="9" fill="#EF4444"/>
    <rect x="9" y="0" width="9" height="9" fill="#2563EB"/>
    <rect x="0" y="9" width="9" height="9" fill="#EAB308"/>
    <rect x="9" y="9" width="9" height="9" fill="#16A34A"/>
  </svg>`;

  return `<div class="card card-black card-wild card-special${dc}${sc}${pc}" ${onclick} title="Wild — Ganti Warna" style="background:#111;position:relative;">
    <div class="wild-corner-circle tl">${miniPie}</div>
    <div class="wild-corner-circle br">${miniPie}</div>
    <div class="wild-oval-wrap">${ovalSVG}</div>
  </div>`;
}

function kartuHTML(k,clickable,idx=-1,disabled=false,playable=false){
  const isWild=k.type==='wild';
  let colorClass=isWild?'card-black card-wild':'card-'+k.color;
  const isSpecial=['skip','reverse','draw2','wild'].includes(k.type);
  if(isSpecial&&!isWild) colorClass+=' card-special';
  const typeLabel=SPECIAL_LABEL[k.type]||'';
  const onclick=clickable&&!disabled&&idx>=0?`onclick="pilihKartu(${idx})"` : '';
  const dc=disabled?' disabled':'';
  const sc=(G.pidx===idx&&clickable)?' selected':'';
  const pc=(playable&&!disabled)?' playable':'';

  if(isWild){
    return wildCardHTML(colorClass,dc,sc,pc,onclick);
  }

  // Kartu special: gunakan SVG ikon bergaya UNO asli
  if(k.type==='skip'){
    const col=k.color==='red'?'#EF4444':k.color==='blue'?'#2563EB':k.color==='green'?'#16A34A':'#D97706';
    const skipSVG=`<svg viewBox="0 0 60 60" width="54" height="54" xmlns="http://www.w3.org/2000/svg">
      <circle cx="30" cy="30" r="26" fill="white" stroke="${col}" stroke-width="0"/>
      <circle cx="30" cy="30" r="26" fill="white"/>
      <line x1="10" y1="50" x2="50" y2="10" stroke="${col}" stroke-width="9" stroke-linecap="round"/>
      <circle cx="30" cy="30" r="21" fill="none" stroke="${col}" stroke-width="7"/>
    </svg>`;
    const skipCorner=`<svg viewBox="0 0 22 22" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="9" fill="rgba(255,255,255,0.9)" stroke="rgba(255,255,255,0.6)" stroke-width="0.5"/>
      <line x1="4" y1="18" x2="18" y2="4" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="11" cy="11" r="7.5" fill="none" stroke="${col}" stroke-width="2.8"/>
    </svg>`;
    return `<div class="card ${colorClass}${dc}${sc}${pc}" ${onclick} title="Lewati">
      <div class="card-oval-white"></div><div class="card-oval"></div>
      <div class="card-inner" style="position:relative;z-index:2;">
        <div class="card-corner tl" style="line-height:1;">${skipCorner}</div>
        <div style="position:relative;z-index:2;">${skipSVG}</div>
        <div class="card-corner br" style="line-height:1;transform:rotate(180deg);">${skipCorner}</div>
      </div>
    </div>`;
  }

  if(k.type==='reverse'){
    const col=k.color==='red'?'#EF4444':k.color==='blue'?'#2563EB':k.color==='green'?'#16A34A':'#D97706';
    // Desain UNO reverse: 2 panah terpisah berlawanan arah, putih, tanpa outline hitam
    // Panah atas di bagian atas lingkaran, panah bawah di bagian bawah — dipisah jelas
    const revSVG=`<svg viewBox="0 0 60 60" width="54" height="54" xmlns="http://www.w3.org/2000/svg">
      <!-- Lingkaran background warna kartu + border putih -->
      <circle cx="30" cy="30" r="26" fill="${col}"/>
      <circle cx="30" cy="30" r="26" fill="none" stroke="white" stroke-width="3.5"/>

      <!-- PANAH ATAS: di bagian atas, menunjuk ke kanan-atas -->
      <!-- Batang -->
      <path d="M 18,32 C 18,24 24,18 34,17"
            fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>
      <!-- Kepala panah kanan-atas -->
      <polygon points="27,8 42,13 34,24" fill="white"/>

      <!-- PANAH BAWAH: di bagian bawah, menunjuk ke kiri-bawah -->
      <!-- Batang -->
      <path d="M 42,28 C 42,36 36,42 26,43"
            fill="none" stroke="white" stroke-width="5" stroke-linecap="round"/>
      <!-- Kepala panah kiri-bawah -->
      <polygon points="33,52 18,47 26,36" fill="white"/>
    </svg>`;
    const revCorner=`<svg viewBox="0 0 22 22" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
      <circle cx="11" cy="11" r="9" fill="${col}"/>
      <circle cx="11" cy="11" r="9" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="1.2"/>
      <!-- mini panah atas -->
      <path d="M 6,13 C 6,10 8,8 12,7.5" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
      <polygon points="9.5,4 14,6 11.5,9.5" fill="white"/>
      <!-- mini panah bawah -->
      <path d="M 16,9 C 16,12 14,14 10,14.5" fill="none" stroke="white" stroke-width="1.8" stroke-linecap="round"/>
      <polygon points="12.5,18 8,16 10.5,12.5" fill="white"/>
    </svg>`;
    return `<div class="card ${colorClass}${dc}${sc}${pc}" ${onclick} title="Balik Arah">
      <div class="card-oval-white"></div><div class="card-oval"></div>
      <div class="card-inner" style="position:relative;z-index:2;">
        <div class="card-corner tl" style="line-height:1;">${revCorner}</div>
        <div style="position:relative;z-index:2;">${revSVG}</div>
        <div class="card-corner br" style="line-height:1;transform:rotate(180deg);">${revCorner}</div>
      </div>
    </div>`;
  }


  if(k.type==='draw2'){
    const col=k.color==='red'?'#EF4444':k.color==='blue'?'#2563EB':k.color==='green'?'#16A34A':'#D97706';
    return `<div class="card ${colorClass}${dc}${sc}${pc}" ${onclick} title="+2 Ambil">
      <div class="card-oval-white"></div><div class="card-oval"></div>
      <div class="card-inner" style="position:relative;z-index:2;">
        <div class="card-corner tl">+2</div>
        <div class="card-number" style="font-size:1.8rem;font-family:'Fredoka One',cursive;position:relative;z-index:2;">+2</div>
        <div class="card-corner br">+2</div>
      </div>
    </div>`;
  }

  const numStyle='';
  return `<div class="card ${colorClass}${dc}${sc}${pc}" ${onclick} title="${k.display}">
    <div class="card-oval-white"></div>
    <div class="card-oval"></div>
    <div class="card-inner">
      <div class="card-corner tl">${k.display}</div>
      <div class="card-number" style="${numStyle}">${k.display}</div>
      <div class="card-corner br">${k.display}</div>
    </div>
  </div>`;
}

// ╔══════════════════════════════════════════════════════╗
// ║              GAME LOGIC                             ║
// ╚══════════════════════════════════════════════════════╝
function bisaDiscard(k,top){
  // Wild selalu bisa dibuang kapan saja
  if(k.type==='wild') return true;
  // Jika wildColor aktif (setelah kartu Wild dimainkan), gunakan warna itu
  if(G.wildColor){
    return k.color===G.wildColor;
  }
  // Jika kartu atas adalah wild tapi belum ada wildColor (fallback)
  if(top.type==='wild') return true;
  // Cocok jika warna sama
  if(k.color===top.color) return true;
  // Cocok jika angka sama (kartu angka)
  if(k.type==='number'&&top.type==='number'&&k.value===top.value) return true;
  // Kartu special cocok jika tipenya sama
  if(k.type!=='number'&&k.type===top.type) return true;
  return false;
}

function pilihKartu(idx){
  if(G.fase!=='pilih') return;
  // Mode Batas Soal: blokir jika pemain sudah selesai
  if(G.gameMode==='batas_soal'&&G.players[G.cur].selesai){
    showToast('⏳ Soalmu sudah selesai! Menunggu pemain lain...','error');
    return;
  }
  playClick();
  const k=G.players[G.cur].hand[idx];
  const top=G.discard[G.discard.length-1];
  if(!bisaDiscard(k,top)){showToast('⚠️ Kartu ini tidak bisa dibuang!');return;}
  if(k.type==='wild'){
    playSpecial();
    G.pidx=idx; G.pkartu=k;
    document.getElementById('color-picker').classList.add('active');
    return;
  }
  if(['skip','reverse','draw2'].includes(k.type)) playSpecial();
  G.pidx=idx; G.pkartu=k;
  bukaJawab(idx,k);
}

// ╔══════════════════════════════════════════════════════╗
// ║              SOAL POOL (NO DUPLICATE SYSTEM)        ║
// ╚══════════════════════════════════════════════════════╝
// soalPool: pool soal yang sudah dikocok untuk sesi ini
// soalPoolIdx: indeks soal berikutnya yang akan diambil
let soalPool=[];
let soalPoolIdx=0;
let soalPoolLevel='';

function initSoalPool(level){
  const soalArr=SOAL[level].soal;
  soalPool=kocok([...soalArr]);
  soalPoolIdx=0;
  soalPoolLevel=level;
}

function ambilSoalBerikutnya(level){
  // Jika level berubah atau pool kosong, inisialisasi ulang
  if(soalPoolLevel!==level||soalPool.length===0){
    initSoalPool(level);
  }
  // Jika pool sudah habis (semua soal sudah keluar), kocok ulang dari awal
  if(soalPoolIdx>=soalPool.length){
    soalPool=kocok([...SOAL[level].soal]);
    soalPoolIdx=0;
  }
  const soal=soalPool[soalPoolIdx];
  soalPoolIdx++;
  return soal;
}

// ╔══════════════════════════════════════════════════════╗
// ║              SOAL OVERLAY                           ║
// ╚══════════════════════════════════════════════════════╝
function bukaJawab(idx,k){
  const topik=SOAL[G.level];
  G.pidx=idx; G.pkartu=k;
  G.psoal=ambilSoalBerikutnya(G.level);
  G.fase='jawab';
  G.soalStart=Date.now();

  const overlay=document.getElementById('soal-overlay');
  overlay.classList.add('active');

  document.getElementById('soal-card-preview').innerHTML=kartuHTML(k,false);

  const diff=G.psoal.diff||'sedang';
  document.getElementById('soal-difficulty').innerHTML=`<span class="diff-badge diff-${diff}">${diff.charAt(0).toUpperCase()+diff.slice(1)}</span>`;
  const totalSoal=topik.soal.length;
  const soalKe=((soalPoolIdx-1)%totalSoal)+1;
  const putaran=Math.floor((soalPoolIdx-1)/totalSoal)+1;
  const putaranTxt=putaran>1?` (Putaran ${putaran})`:'';
  document.getElementById('soal-topic').textContent='Topik: '+topik.nama+' — Soal '+soalKe+'/'+totalSoal+putaranTxt;
  document.getElementById('soal-text').innerHTML=G.psoal.soal;
  // Tampilkan gambar jika ada
  const gambarEl=document.getElementById('soal-gambar');
  if(G.psoal.gambar){
    gambarEl.innerHTML=G.psoal.gambar;
    gambarEl.style.display='block';
  } else {
    gambarEl.innerHTML='';
    gambarEl.style.display='none';
  }
  document.getElementById('feedback').textContent='';
  document.getElementById('feedback').className='feedback';
  // Render KaTeX jika tersedia
  if(typeof renderMathInElement!=='undefined'){
    renderMathInElement(document.getElementById('soal-text'),{
      delimiters:[
        {left:'$$',right:'$$',display:true},
        {left:'$',right:'$',display:false},
        {left:'\\(',right:'\\)',display:false},
        {left:'\\[',right:'\\]',display:true}
      ],throwOnError:false
    });
  }

  const isSpecial=['skip','reverse','draw2','wild'].includes(k.type);
  const isMC = isSpecial || G.psoal.tipe === 'mc';

  if(isMC){
    // Pilihan ganda untuk kartu spesial atau soal bertipe mc
    document.getElementById('jawab-row-text').style.display='none';
    document.getElementById('mc-submit-row').style.display='block';
    setupMC(G.psoal);
  } else {
    document.getElementById('mc-options').style.display='none';
    document.getElementById('mc-submit-row').style.display='none';
    document.getElementById('jawab-row-text').style.display='flex';
    document.getElementById('jawab-input').value='';
    document.getElementById('jawab-input').disabled=false;
    setTimeout(()=>document.getElementById('jawab-input').focus(),300);
  }

  const timerDetik=diff==='mudah'?30:diff==='sedang'?60:90;
  startTimer(timerDetik);

  if(k.type==='draw2'){
    document.getElementById('info-box').textContent='⚠️ Draw 2! Jawab soal sulit. Benar=aman, Salah=+2 kartu!';
  }
}

function setupMC(soalObj){
  const mc=document.getElementById('mc-options');
  mc.style.display='grid';
  mc.innerHTML='';
  G.pilihanMC=null;

  // Generate fake options based on the correct answer
  const kunci=soalObj.jawaban;
  const options=buatPilihanGanda(kunci,4);

  options.forEach(opt=>{
    const btn=document.createElement('button');
    btn.className='mc-btn';
    btn.textContent=opt;
    btn.onclick=()=>{
      if(G.pilihanMC!==null) return;
      G.pilihanMC=opt;
      mc.querySelectorAll('.mc-btn').forEach(b=>b.classList.remove('mc-selected'));
      btn.classList.add('mc-selected');
    };
    mc.appendChild(btn);
  });
}

function buatPilihanGanda(kunci,n){
  // Generate plausible wrong answers
  const wrongPool=[];
  const topik=SOAL[G.level];
  topik.soal.forEach(s=>{
    if(s.jawaban!==kunci) wrongPool.push(s.jawaban);
  });
  // Shuffle wrong
  const shuffledWrong=kocok([...new Set(wrongPool)]).slice(0,n-1);
  while(shuffledWrong.length<n-1) shuffledWrong.push('???');
  const all=[kunci,...shuffledWrong.slice(0,n-1)];
  return kocok(all);
}

function closeSoalOverlay(){
  document.getElementById('soal-overlay').classList.remove('active');
  stopTimer();
}

function cekJawaban(){
  if(G.fase!=='jawab') return;
  const isSpecial=['skip','reverse','draw2','wild'].includes(G.pkartu?.type);
  const isMCJawab = isSpecial || G.psoal?.tipe === 'mc';
  let jawab,kunci;

  if(isMCJawab){
    // Pilihan ganda
    if(G.pilihanMC===null){showToast('⚠️ Pilih salah satu jawaban!');return;}
    jawab=String(G.pilihanMC).toLowerCase().replace(/\s+/g,'');
  } else {
    const inp=document.getElementById('jawab-input');
    jawab=inp.value.trim().toLowerCase().replace(/\s+/g,'');
    if(!jawab){showToast('⚠️ Tulis jawaban dulu!');return;}
    inp.disabled=true;
  }

  kunci=String(G.psoal.jawaban).toLowerCase().replace(/\s+/g,'');
  stopTimer();

  const benar=(jawab===kunci);
  const waktuJawab=(Date.now()-G.soalStart)/1000;
  const fb=document.getElementById('feedback');

  // Mark MC buttons
  if(isMCJawab){
    const mc=document.getElementById('mc-options');
    mc.querySelectorAll('.mc-btn').forEach(b=>{
      const bVal=b.textContent.toLowerCase().replace(/\s+/g,'');
      if(bVal===kunci) b.classList.add('mc-correct');
      else if(b.classList.contains('mc-selected')) b.classList.add('mc-wrong');
      b.onclick=null;
    });
  }

  if(benar){
    playBenar();
    // Scoring — skor TINGGI = lebih baik
    // Poin dasar berdasarkan kesulitan soal
    const diffPoin=G.psoal.diff==='mudah'?10:G.psoal.diff==='sedang'?20:30;
    // Bonus kecepatan: makin cepat makin banyak
    const timerTotal=G.psoal.diff==='mudah'?30:G.psoal.diff==='sedang'?60:90;
    const speedRatio=Math.max(0,(timerTotal-waktuJawab)/timerTotal);
    const speedBonus=Math.round(speedRatio*30); // maks +30 poin
    // Bonus streak
    G.players[G.cur].streak++;
    const streakBonus=G.players[G.cur].streak>=3?15:G.players[G.cur].streak>=2?5:0;
    const totalPoin=diffPoin+speedBonus+streakBonus;
    G.players[G.cur].score+=totalPoin;
    G.players[G.cur].benar++;
    // Catat waktu jawaban untuk rata-rata
    G.players[G.cur].totalWaktu=(G.players[G.cur].totalWaktu||0)+waktuJawab;
    // Mode Batas Soal: hitung soal yang dijawab (benar = kartu berhasil dimainkan = soal terhitung)
    if(G.gameMode==='batas_soal'){
      G.players[G.cur].soalDijawab++;
      if(G.players[G.cur].soalDijawab>=G.batasSoal){
        G.players[G.cur].selesai=true;
      }
    }
    let pesan=`✓ Benar! +${totalPoin} poin 🎉`;
    if(speedBonus>0) pesan+=` (cepat +${speedBonus})`;
    if(streakBonus>0) pesan+=` (streak +${streakBonus})`;
    if(G.gameMode==='batas_soal'&&G.players[G.cur].selesai) pesan+=` — Soal selesai! 🏁`;
    fb.textContent=pesan;
    fb.className='feedback benar';
    setTimeout(()=>{closeSoalOverlay();prosesKartu(G.pkartu,true);},900);
  } else {
    playSalah();
    G.players[G.cur].streak=0;
    G.players[G.cur].salah++;
    // Mode Batas Soal: jawaban salah pun tetap menghitung soal (soal sudah muncul = terhitung)
    if(G.gameMode==='batas_soal'){
      G.players[G.cur].soalDijawab++;
      if(G.players[G.cur].soalDijawab>=G.batasSoal){
        G.players[G.cur].selesai=true;
      }
    }
    fb.textContent=`✗ Salah! Jawaban: ${G.psoal.jawaban}`;
    fb.className='feedback salah';
    setTimeout(()=>{
      closeSoalOverlay();
      // Mode kartu habis: penalti kartu seperti biasa
      // Mode batas soal: tidak ada penalti kartu
      if(G.gameMode!=='batas_soal'){
        const penalti=ambilDariDeck(1);
        if(penalti&&penalti.length>0) G.players[G.cur].hand.push(...penalti);
        render();
        showToast('🃏 +1 kartu penalti!','error');
      }
      prosesKartu(G.pkartu,false);
    },1900);
  }
}

function nextPlayerIdx(skip=false){
  const n=G.players.length;
  return skip
    ?(G.cur+G.dir*2+n*10)%n
    :(G.cur+G.dir+n*10)%n;
}

function prosesKartu(k,jawabBenar){
  const cur=G.cur;
  const opp=nextPlayerIdx();

  // Remove card from hand only if correct
  if(jawabBenar){
    G.players[cur].hand.splice(G.pidx,1);
    if(k.type!=='wild') G.wildColor=null; // Reset wildColor hanya saat non-wild dimainkan
    G.discard.push(k);
  } else if(k.type==='wild'){
    G.wildColor=null; // Batalkan pilihan warna jika wild gagal dijawab
  }

  if(G.players[cur].hand.length===0&&G.gameMode!=='batas_soal'){showWin(G.players[cur].name);return;}
  // Mode Batas Soal: jika tangan kosong tapi soal belum selesai, ambil kartu dari deck otomatis
  if(G.gameMode==='batas_soal'&&G.players[cur].hand.length===0&&!G.players[cur].selesai){
    G.players[cur].hand.push(...ambilDariDeck(3));
  }

  let skip=false;
  if(jawabBenar){
    if(k.type==='reverse'){
      G.dir*=-1;
      showToast('🔄 Arah dibalik!');
    } else if(k.type==='skip'){
      skip=true;
      showToast(`⊘ ${G.players[opp].name} dilewati!`);
    } else if(k.type==='draw2'){
      G.players[opp].hand.push(...ambilDariDeck(2));
      skip=true;
      showToast(`⚡ ${G.players[opp].name} ambil 2 kartu!`,'error');
    }
  }
  nextTurn(skip);
}

function drawCard(){
  if(G.fase!=='pilih'){showToast('⏳ Selesaikan soal dulu!');return;}
  // Mode Batas Soal: blokir ambil kartu jika pemain sudah selesai
  if(G.gameMode==='batas_soal'&&G.players[G.cur].selesai){
    showToast('⏳ Soalmu sudah selesai! Menunggu pemain lain...','error');
    return;
  }
  playClick();
  const extra=ambilDariDeck(1);
  if(!extra||extra.length===0){
    showToast('⚠️ Deck kosong!');
    nextTurn();
    return;
  }
  G.players[G.cur].hand.push(...extra);
  render();
  showToast('🃏 Kartu diambil — giliran berpindah.');
  setTimeout(()=>nextTurn(), 1500);
}

function ambilDariDeck(n){
  if(G.deck.length<n){
    const top=G.discard.pop();
    G.deck=kocok(G.discard);
    G.discard=[top];
    showToast('🔀 Deck dikocok ulang!');
  }
  return G.deck.splice(0,Math.min(n,G.deck.length));
}

function pilihWarna(w){
  G.wildColor=w;
  document.getElementById('color-picker').classList.remove('active');
  bukaJawab(G.pidx,G.pkartu);
}

// ╔══════════════════════════════════════════════════════╗
// ║              TIMER                                  ║
// ╚══════════════════════════════════════════════════════╝
function startTimer(detik){
  stopTimer();
  timerSisa=detik;
  updateTimerUI(detik,detik);
  timerID=setInterval(()=>{
    timerSisa--;
    updateTimerUI(timerSisa,detik);
    if(timerSisa<=0){
      stopTimer();
      const fb=document.getElementById('feedback');
      const msgTimer=G.gameMode==='batas_soal'?'⏰ Waktu habis! (Mode Batas Soal: tidak ada penalti kartu)':'⏰ Waktu habis! Penalti 1 kartu.';
      fb.textContent=msgTimer;
      fb.className='feedback salah';
      playSalah();
      document.getElementById('jawab-input').disabled=true;
      G.players[G.cur].streak=0;
      G.players[G.cur].salah++;
      // Mode Batas Soal: hitung soal habis waktu
      if(G.gameMode==='batas_soal'){
        G.players[G.cur].soalDijawab++;
        if(G.players[G.cur].soalDijawab>=G.batasSoal) G.players[G.cur].selesai=true;
      }
      setTimeout(()=>{
        closeSoalOverlay();
        if(G.gameMode!=='batas_soal'){
          const penalti=ambilDariDeck(1);
          if(penalti&&penalti.length>0) G.players[G.cur].hand.push(...penalti);
          render();
          showToast('🃏 +1 kartu penalti!','error');
        }
        prosesKartu(G.pkartu,false);
      },1600);
    }
  },1000);
}

function updateTimerUI(sisa,total){
  const bar=document.getElementById('timer-bar');
  const label=document.getElementById('timer-label-text');
  if(!bar||!label) return;
  const pct=(sisa/total)*100;
  bar.style.width=pct+'%';
  label.textContent=sisa;
  if(sisa<=10) bar.classList.add('danger'); else bar.classList.remove('danger');
}

function stopTimer(){if(timerID){clearInterval(timerID);timerID=null;}}

// ╔══════════════════════════════════════════════════════╗
// ║              MATHUNO & UNOGAME                      ║
// ╚══════════════════════════════════════════════════════╝
function teriakMathUno(){
  playMathUno();
  G.players[G.cur].mathUno=true;
  showToast('🃏 MathUno! — '+G.players[G.cur].name,'success');
}

function teriakUnoGame(){
  if(G.players[G.cur].hand.length===0) showWin(G.players[G.cur].name);
}

// Check MathUno penalty
function cekMathUnoPenalty(){
  const cur=G.cur;
  const p=G.players[cur];
  if(p.hand.length===1&&!p.mathUno){
    p.hand.push(...ambilDariDeck(2));
    playPenalty();
    showToast('⚠️ '+p.name+' lupa menekan MathUno! +2 kartu!','error');
    p.mathUno=false;
    return true;
  }
  p.mathUno=false;
  return false;
}

// ╔══════════════════════════════════════════════════════╗
// ║              WIN — MODE BATAS SOAL                  ║
// ╚══════════════════════════════════════════════════════╝
function showWinBatasSoal(){
  stopTimer();
  playWin();
  // Urutkan berdasarkan skor tertinggi
  const sorted=[...G.players].sort((a,b)=>b.score-a.score);
  const winner=sorted[0];
  document.getElementById('win-title').textContent=winner.name+' Menang! 🏆';
  document.getElementById('win-sub').textContent=`Mode Batas Soal — ${G.batasSoal} soal per pemain — poin tertinggi menang!`;

  const sc=document.getElementById('win-scorecard');
  sc.innerHTML='<div style="font-size:.7rem;font-weight:800;color:#A5B4FC;text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px;">📊 Papan Skor — Poin Tertinggi Menang (Kemampuan Akademik)</div>';
  sorted.forEach((p,i)=>{
    const acc=p.benar+p.salah>0?Math.round(p.benar/(p.benar+p.salah)*100):0;
    const rataWaktu=p.benar>0?((p.totalWaktu||0)/p.benar).toFixed(1):'—';
    const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1)+'.';
    const isWinner=i===0;
    sc.innerHTML+=`<div class="win-score-row" style="${isWinner?'border-color:rgba(252,211,77,.4);':''}">
      <span class="win-score-rank">${medal}</span>
      <span class="win-score-name" style="${isWinner?'color:#FCD34D;':''}">${p.name}</span>
      <span class="win-score-pts" style="${isWinner?'color:#FCD34D;':''}">${p.score} pts</span>
    </div>
    <div class="win-stat" style="padding:0 28px 6px;display:flex;gap:14px;flex-wrap:wrap;">
      <span>✓ Benar: <strong style="color:#4ADE80">${p.benar}</strong></span>
      <span>✗ Salah: <strong style="color:#F87171">${p.salah}</strong></span>
      <span>📋 Soal: <strong style="color:#A5B4FC">${p.soalDijawab}/${G.batasSoal}</strong></span>
      <span>🎯 Akurasi: <strong style="color:#A5B4FC">${acc}%</strong></span>
      <span>⚡ Rata-rata: <strong style="color:#FCD34D">${rataWaktu}dtk</strong></span>
    </div>`;
  });

  showScreen('screen-win');
  createConfetti();
}

// ╔══════════════════════════════════════════════════════╗
// ║              WIN                                    ║
// ╚══════════════════════════════════════════════════════╝
function showWin(nama){
  stopTimer();
  playWin();
  document.getElementById('win-title').textContent=nama+' Menang! 🏆';
  document.getElementById('win-sub').textContent='Mode Kartu Habis — kartu pertama habis menang!';

  // Mode Kartu Habis: pemenang (kartu habis) di posisi 1,
  // sisanya urutkan berdasarkan sisa kartu PALING SEDIKIT
  const winner=G.players.find(p=>p.name===nama);
  const others=[...G.players].filter(p=>p.name!==nama).sort((a,b)=>a.hand.length-b.hand.length);
  const sorted=[winner,...others];

  const sc=document.getElementById('win-scorecard');
  sc.innerHTML='<div style="font-size:.7rem;font-weight:800;color:#A5B4FC;text-transform:uppercase;letter-spacing:.07em;margin-bottom:8px;">📊 Papan Skor (Sisa Kartu Sedikit = Peringkat Lebih Baik)</div>';
  sorted.forEach((p,i)=>{
    const acc=p.benar+p.salah>0?Math.round(p.benar/(p.benar+p.salah)*100):0;
    const rataWaktu=p.benar>0?((p.totalWaktu||0)/p.benar).toFixed(1):'—';
    const medal=i===0?'🥇':i===1?'🥈':i===2?'🥉':(i+1)+'.';
    const isWinner=i===0;
    sc.innerHTML+=`<div class="win-score-row" style="${isWinner?'border-color:rgba(252,211,77,.4);':''}">
      <span class="win-score-rank">${medal}</span>
      <span class="win-score-name" style="${isWinner?'color:#FCD34D;':''}">${p.name}</span>
      <span class="win-score-pts" style="${isWinner?'color:#FCD34D;':''}">${p.score} pts</span>
    </div>
    <div class="win-stat" style="padding:0 28px 6px;display:flex;gap:14px;flex-wrap:wrap;">
      <span>✓ Benar: <strong style="color:#4ADE80">${p.benar}</strong></span>
      <span>✗ Salah: <strong style="color:#F87171">${p.salah}</strong></span>
      <span>🃏 Sisa: <strong style="color:#FCD34D">${p.hand.length} kartu</strong></span>
      <span>🎯 Akurasi: <strong style="color:#A5B4FC">${acc}%</strong></span>
      <span>⚡ Rata-rata: <strong style="color:#FCD34D">${rataWaktu}dtk</strong></span>
    </div>`;
  });

  showScreen('screen-win');
  createConfetti();
}

function createConfetti(){
  const wrap=document.getElementById('confetti-wrap');
  wrap.innerHTML='';
  const colors=['#EF4444','#3B82F6','#22C55E','#EAB308','#8B5CF6','#EC4899','#FCD34D'];
  for(let i=0;i<80;i++){
    const piece=document.createElement('div');
    piece.className='confetti-piece';
    piece.style.left=Math.random()*100+'vw';
    piece.style.background=colors[Math.floor(Math.random()*colors.length)];
    piece.style.width=(8+Math.random()*14)+'px';
    piece.style.height=(8+Math.random()*14)+'px';
    piece.style.animationDuration=(2.2+Math.random()*3)+'s';
    piece.style.animationDelay=Math.random()*2.5+'s';
    piece.style.borderRadius=Math.random()>.5?'50%':'2px';
    wrap.appendChild(piece);
  }
}

// ╔══════════════════════════════════════════════════════╗
// ║              NAVIGATION                             ║
// ╚══════════════════════════════════════════════════════╝
function showScreen(id){
  stopTimer();
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}
function showRules(){const el=document.getElementById('screen-rules');el.classList.add('active');setTimeout(()=>{el.scrollTop=0;},10);}
function hideRules(){document.getElementById('screen-rules').classList.remove('active');}
function confirmQuit(){
  document.getElementById('quit-modal').classList.add('active');
}
function closeQuitModal(){
  document.getElementById('quit-modal').classList.remove('active');
}
function doQuit(){
  document.getElementById('quit-modal').classList.remove('active');
  stopTimer();
  showScreen('screen-menu');
}

// ╔══════════════════════════════════════════════════════╗
// ║              TOAST                                  ║
// ╚══════════════════════════════════════════════════════╝
let toastTmr;
function showToast(msg,type=''){
  const t=document.getElementById('toast');
  t.textContent=msg;
  t.className='toast show'+(type?' '+type:'');
  clearTimeout(toastTmr);
  toastTmr=setTimeout(()=>t.classList.remove('show'),3200);
}

// ╔══════════════════════════════════════════════════════╗
// ║              DARK/LIGHT MODE                        ║
// ╚══════════════════════════════════════════════════════╝
function toggleGroupInfo(){
  const body=document.getElementById('group-card-body');
  const icon=document.getElementById('group-toggle-icon');
  if(!body||!icon) return;
  const isCollapsed=body.classList.toggle('collapsed');
  icon.textContent=isCollapsed?'▼':'▲';
}

function toggleMode(){
  const isLight=document.body.classList.toggle('light');
  const icon=isLight?'☀️':'🌙';
  const mb=document.getElementById('mode-btn');
  const mbg=document.getElementById('mode-btn-game');
  if(mb) mb.textContent=icon;
  if(mbg) mbg.textContent=icon;
  localStorage.setItem('mathuno-mode',isLight?'light':'dark');
}
if(localStorage.getItem('mathuno-mode')==='light'){
  document.body.classList.add('light');
  const mb=document.getElementById('mode-btn');
  const mbg=document.getElementById('mode-btn-game');
  if(mb) mb.textContent='☀️';
  if(mbg) mbg.textContent='☀️';
}



// Inisialisasi KaTeX auto-render setelah dokumen siap
document.addEventListener("DOMContentLoaded", function() {
  if (typeof renderMathInElement !== 'undefined') {
    renderMathInElement(document.body, {
      delimiters: [
        {left: '$$', right: '$$', display: true},
        {left: '$', right: '$', display: false},
        {left: '\\(', right: '\\)', display: false},
        {left: '\\[', right: '\\]', display: true}
      ],
      throwOnError: false
    });
  }
});