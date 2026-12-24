const originalWatches = [
  {name:"AUREL NOIR",type:"AUREL · AUTOMATIC",desc:"A refined mechanical silhouette with a deep obsidian dial.",label:"LUXTIME",sub:"AUTOMATIC · 100M",theme:"classic"},
  {name:"MERIDIAN BLUE",type:"MERIDIAN · SPORT",desc:"A confident blue sunburst dial for a modern sports look.",label:"MERIDIAN",sub:"CHRONOMETER",theme:"blue"},
  {name:"SKELETON X",type:"SKELETON · OPEN HEART",desc:"An architectural open-work face with an engineered character.",label:"SKELETON X",sub:"PRECISION · OPEN HEART",theme:"skeleton"},
  {name:"AQUA MARINE",type:"AQUA · OCEAN SERIES",desc:"A live clock with a playful underwater dial.",label:"AQUA",sub:"OCEAN · 300M",theme:"aqua"},
  {name:"NEO FUTURE",type:"NEO · DIGITAL",desc:"A clean digital display with a futuristic finish.",label:"N E O",sub:"DIGITAL SYSTEM",theme:"digital"},
  {name:"GREEN DIVER",type:"ROLEX-INSPIRED · DIVER",desc:"A deep green diver concept with a gold edged bezel.",label:"LUXTIME",sub:"DIVER · 300M",theme:"role-green"},
  {name:"BLUE GMT",type:"ROLEX-INSPIRED · TRAVEL",desc:"A blue and red travel dial with a second time-zone accent.",label:"LUXTIME",sub:"GMT · DUAL TIME",theme:"role-gmt"},
  {name:"CHAMPAGNE DATE",type:"ROLEX-INSPIRED · CLASSIC",desc:"A warm champagne dial with a polished, dress-watch finish.",label:"LUXTIME",sub:"AUTOMATIC · DATE",theme:"role-date"},
  {name:"RACING CHRONO",type:"ROLEX-INSPIRED · RACING",desc:"A dark chronograph concept with bright timing accents.",label:"LUXTIME",sub:"CHRONOGRAPH · TACHY",theme:"role-race"}
];
const conceptNames = ["APEX VERDE","AZURE VELOCITY","CARBON INFERNO","ROSE CHRONO","EMERALD ORBIT","TITANIUM NOIR","VIOLET PHANTOM","MIDNIGHT BLUE","CRIMSON RACER","IVORY ROYALE","OBSIDIAN PULSE","DIAMOND ECLIPSE","ELECTRIC SAPPHIRE","COPPER VORTEX","EMERALD CIRCUIT","SCARLET EDGE","GOLDEN APEX","CRYSTAL VELOCITY","MAGENTA PHANTOM","CARBON ROYALE"];
const concepts = conceptNames.map((name) => ({name,type:"FUTURE HOROLOGY · ORIGINAL CONCEPT",desc:`${name} — one of the 20 futuristic watch concepts supplied in your PDF. The phone clock remains live while you explore the art.`,image:`concepts/${name.toLowerCase().replaceAll(" ","-")}.jpg`}));
const watches = [...originalWatches, ...concepts];
let selected = Math.max(0, Math.min(watches.length - 1, Number(localStorage.getItem("lux-watch-index") || 0)));
const $ = (id) => document.getElementById(id);
function renderWatch() {
  const w = watches[selected];
  $("watchName").textContent = w.name;
  $("watchType").textContent = w.type;
  $("watchCount").textContent = `${String(selected + 1).padStart(2,"0")} / ${String(watches.length).padStart(2,"0")}`;
  $("watchDesc").textContent = w.desc;
  $("dialLabel").textContent = w.label || "LUXTIME";
  $("subLabel").textContent = w.sub || "FUTURE HOROLOGY";
  const imageMode = Boolean(w.image);
  $("watch").hidden = imageMode;
  $("conceptPhoto").hidden = !imageMode;
  if (imageMode) {
    $("conceptImage").src = w.image;
    $("conceptImage").alt = `${w.name} futuristic luxury watch concept from the user supplied PDF`;
  }
  $("watch").className = `watch ${w.theme || "classic"}`;
  $("dial").style.background = ({
    classic:"radial-gradient(circle at 35% 25%,#344e63,#101c29 54%,#050a10)",
    blue:"radial-gradient(circle at 35% 25%,#4d8ab0,#12365a 55%,#071322)",
    skeleton:"repeating-conic-gradient(#5b6672 0deg 8deg,#18222d 8deg 16deg)",
    aqua:"radial-gradient(circle at 35% 25%,#2b9ca8,#07334b 58%,#03131d)",
    digital:"linear-gradient(145deg,#102a32,#071014)",
    "role-green":"radial-gradient(circle at 35% 25%,#2c704e,#071d17 60%,#04100d)",
    "role-gmt":"radial-gradient(circle at 35% 25%,#29628b,#0b1b34 60%,#100b18)",
    "role-date":"radial-gradient(circle at 35% 25%,#d0b87d,#67502a 57%,#211a11)",
    "role-race":"radial-gradient(circle at 35% 25%,#3b4651,#0c141e 55%,#05090e)"
  })[w.theme || "classic"];
  document.querySelectorAll(".fish").forEach((fish) => fish.hidden = w.theme !== "aqua");
  $("digital").hidden = w.theme !== "digital";
  $("gmtHand").hidden = !$("gmtButton").classList.contains("active");
  $("watch").style.setProperty("--accent", w.theme?.startsWith("role-") ? ({"role-green":"#d7c080","role-gmt":"#75baf1","role-date":"#f0d697","role-race":"#ff855f"}[w.theme]) : "#d8bd82");
  document.querySelectorAll(".watch-tile").forEach((node, index) => node.classList.toggle("selected", index === selected));
  buildDots();
  $("gmtHand").hidden = !$("gmtButton").classList.contains("active");
  localStorage.setItem("lux-watch-index", String(selected));
  localStorage.setItem("lux-watch-name", w.name);
}
function buildDots() {
  const dots=$("dots"); dots.replaceChildren();
  const first=Math.max(0,Math.min(selected-2,watches.length-5));
  for(let index=first;index<Math.min(watches.length,first+5);index++){
    const button=document.createElement("button"); button.type="button";
    button.setAttribute("aria-label",`Select ${watches[index].name}`);
    button.classList.toggle("active",index===selected);
    button.addEventListener("click",()=>{selected=index;renderWatch();}); dots.append(button);
  }
}
function makeGallery() {
  const gallery = $("gallery");
  watches.forEach((watch, index) => {
    const button = document.createElement("button");
    button.className = "watch-tile";
    button.type = "button";
    button.setAttribute("aria-label", `Select ${watch.name}`);
    const preview = document.createElement("span");
    preview.className = "tile-preview";
    if (watch.image) {
      const img = document.createElement("img");
      img.src = watch.image; img.alt = ""; img.loading = "lazy";
      preview.append(img);
    } else {
      const dial = document.createElement("span");
      dial.className = `mini-dial ${watch.theme}`;
      dial.textContent = watch.theme === "digital" ? "12:45" : watch.theme.startsWith("role-") ? "L" : watch.theme === "aqua" ? "◌" : "LUX";
      preview.append(dial);
    }
    const title = document.createElement("b"); title.textContent = watch.name;
    const type = document.createElement("small"); type.textContent = watch.type;
    button.append(preview, title, type);
    button.addEventListener("click", () => { selected = index; renderWatch(); window.scrollTo({top:0,behavior:"smooth"}); });
    gallery.append(button);
  });
}
function tick() {
  const d = new Date(), h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
  const pad = (n) => String(n).padStart(2,"0");
  $("bigTime").textContent = `${pad(h)}:${pad(m)}:${pad(s)}`;
  $("dateText").textContent = d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"2-digit"}).toUpperCase();
  $("hourHand").style.transform = `translateX(-50%) rotate(${(h%12)*30+m*.5}deg)`;
  $("minuteHand").style.transform = `translateX(-50%) rotate(${m*6+s*.1}deg)`;
  $("secondHand").style.transform = `translateX(-50%) rotate(${s*6}deg)`;
  $("digital").textContent = `${pad(h)}:${pad(m)}`;
  $("dateWindow").textContent = pad(d.getDate());
  const gmt = new Date(d.getTime() + 2 * 60 * 60 * 1000);
  $("gmtHand").style.transform = `translateX(-50%) rotate(${gmt.getHours()*30+gmt.getMinutes()*.5}deg)`;
  $("gmtReadout").textContent = $("gmtButton").classList.contains("active") ? `GMT +02 · ${pad(gmt.getHours())}:${pad(gmt.getMinutes())}` : "LOCAL TIME";
  if (chronoRunning) {
    const elapsed = performance.now() - chronoStarted + chronoElapsed;
    const tenths = Math.floor(elapsed / 100) % 10;
    const seconds = Math.floor(elapsed / 1000);
    $("chronoReadout").textContent = `CHRONO ${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}.${tenths}`;
  }
}
function setAlarm() {
  const [h,m] = $("alarmTime").value.split(":").map(Number);
  const label = $("alarmLabel").value.trim() || "Your reminder";
  if (!Number.isInteger(h) || !Number.isInteger(m)) { alert("Choose a valid reminder time."); return; }
  if (window.Lux) {
    Lux.scheduleReminder(h,m,label);
    $("assistantMessage").textContent = `Your phone reminder is set for ${$("alarmTime").value}.`;
  } else {
    const key = `lux-reminder-${Date.now()}`;
    localStorage.setItem(key, JSON.stringify({hour:h,minute:m,label}));
    $("assistantMessage").textContent = `Reminder saved for ${$("alarmTime").value}. Open this page to check it.`;
  }
}
function sayHello() {
  const phrase = "Hello. This is LUXTIME, your personal time assistant. How can I help you today?";
  if (window.Lux) Lux.speak(phrase);
  else if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(phrase));
  $("assistantMessage").textContent = phrase;
}
function startVoice() {
  $("heard").textContent = "Listening…";
  if (window.Lux?.startVoiceRecognition) { Lux.startVoiceRecognition(); return; }
  if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new Recognition();
    recognition.onresult = (event) => voiceResult(event.results[0][0].transcript);
    recognition.onerror = () => voiceResult("I couldn't hear that. Try again.");
    recognition.start();
  } else $("heard").textContent = "Speech recognition is not available on this device.";
}
function voiceResult(text) {
  $("heard").textContent = `You said: ${text}`;
  const words = text.toLowerCase();
  let answer = "I can tell you the time, greet you, or help you set a reminder.";
  if (words.includes("hello") || words.includes("hi")) answer = "Hello there. LUXTIME is listening. Would you like the time or a reminder?";
  else if (words.includes("time")) answer = `The current time is ${new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}.`;
  else if (words.includes("wake") || words.includes("alarm") || words.includes("reminder")) answer = "Set a phone reminder in the reminder panel below.";
  $("assistantMessage").textContent = answer;
  if (window.Lux) Lux.speak(answer); else if ("speechSynthesis" in window) speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
}
function setFullscreen(enabled) {
  document.body.classList.toggle("arcade-fullscreen", false);
  document.body.classList.toggle("watch-fullscreen", enabled);
  if (window.Lux?.setFullscreen) Lux.setFullscreen(enabled);
  if (!enabled) window.scrollTo(0,0);
}
let chronoRunning = false, chronoStarted = 0, chronoElapsed = 0;
$("chronoButton").addEventListener("click", () => {
  if (chronoRunning) { chronoElapsed += performance.now() - chronoStarted; chronoRunning = false; $("chronoButton").textContent = "START CHRONO"; }
  else { chronoStarted = performance.now(); chronoRunning = true; $("chronoButton").textContent = "STOP CHRONO"; }
});
$("chronoReset").addEventListener("click", () => { chronoRunning = false; chronoElapsed = 0; $("chronoButton").textContent = "START CHRONO"; $("chronoReadout").textContent = "CHRONO 00:00.0"; });
$("lumeButton").addEventListener("click", () => { const on = document.body.classList.toggle("lume-active"); $("lumeButton").classList.toggle("active", on); $("lumeButton").textContent = on ? "LUME ON" : "LUME OFF"; });
$("gmtButton").addEventListener("click", () => { const on = $("gmtButton").classList.toggle("active"); $("gmtButton").textContent = on ? "GMT ON" : "GMT OFF"; $("gmtHand").hidden = !on; tick(); });
let depthView = localStorage.getItem("lux-3d-view") !== "false";
function setDepthView(enabled) {
  depthView = enabled; localStorage.setItem("lux-3d-view", String(enabled));
  document.body.classList.toggle("depth-view", enabled); $("threeDButton").classList.toggle("active", enabled);
  $("threeDButton").textContent = enabled ? "3D VIEW ON" : "3D VIEW OFF";
}
$("threeDButton").addEventListener("click", () => setDepthView(!depthView));
$("previousWatch").addEventListener("click", () => { selected = (selected + watches.length - 1) % watches.length; renderWatch(); });
$("nextWatch").addEventListener("click", () => { selected = (selected + 1) % watches.length; renderWatch(); });
$("fullscreenCollection").addEventListener("click", () => { setFullscreen(false); $("collection-page").scrollIntoView({behavior:"smooth"}); });
$("arcadeExit").addEventListener("click", () => setFullscreen(true));
function showArcadeFullscreen() {
  document.body.classList.remove("watch-fullscreen"); document.body.classList.add("arcade-fullscreen");
  if (window.Lux?.setFullscreen) Lux.setFullscreen(true);
  $("arcade-page").scrollIntoView();
}
const tiltTarget = $("conceptPhoto");
let dragStart = null;
$("watch-page").addEventListener("pointerdown", (event) => { dragStart = {x:event.clientX,y:event.clientY,moved:false}; });
$("watch-page").addEventListener("pointermove", (event) => {
  if (!depthView || !dragStart) return;
  const dx=event.clientX-dragStart.x, dy=event.clientY-dragStart.y;
  if (Math.abs(dx)+Math.abs(dy)>7) dragStart.moved=true;
  const x=Math.max(-13,Math.min(13,dx*.14)), y=Math.max(-11,Math.min(11,-dy*.16));
  $("watch").style.setProperty("--tilt-x",`${y}deg`); $("watch").style.setProperty("--tilt-y",`${x}deg`);
  tiltTarget.style.setProperty("--tilt-x",`${y}deg`); tiltTarget.style.setProperty("--tilt-y",`${x}deg`);
});
$("watch-page").addEventListener("pointerup", (event) => {
  if (dragStart?.moved && Math.abs(event.clientX-dragStart.x)>80) { selected=(selected+(event.clientX<dragStart.x?1:watches.length-1))%watches.length; renderWatch(); }
  dragStart=null;
});
$("watch-page").addEventListener("pointercancel",()=>{dragStart=null;});
$("watch-page").addEventListener("pointerleave",()=>{ if(!dragStart){$("watch").style.setProperty("--tilt-x","0deg");$("watch").style.setProperty("--tilt-y","0deg");tiltTarget.style.setProperty("--tilt-x","0deg");tiltTarget.style.setProperty("--tilt-y","0deg");} });
$("fullscreenButton").addEventListener("click", () => setFullscreen(true));
$("fullscreenExit").addEventListener("click", () => setFullscreen(false));
$("fullscreenArcade").addEventListener("click", () => { showArcadeFullscreen(); startGame(); });
$("fullscreenDashboard").addEventListener("click", () => openDashboard());
$("dashboardButton").addEventListener("click", openDashboard);
$("setAlarmButton").addEventListener("click", setAlarm);
$("returnWatch").addEventListener("click", () => setFullscreen(true));
document.querySelectorAll(".experience-nav [data-target]").forEach((button) => button.addEventListener("click", () => document.getElementById(button.dataset.target).scrollIntoView({behavior:"smooth"})));
function openDashboard() {
  if (window.Lux?.openDashboard) Lux.openDashboard();
  else if (location.pathname.startsWith("/luxtime/")) location.href = "/";
  else $("assistantMessage").textContent = "Connect the EA dashboard from the phone app controls.";
}

// Offline target defense game. Rendering and touch input run in local HTML5; C++ scores hits on Android.
const canvas = $("gameCanvas"), ctx = canvas.getContext("2d");
let game = {running:false,paused:false,score:0,wave:1,lives:3,targets:[],shots:[],last:0,spawn:0,streak:0,raf:0};
function resetGame() {
  if (game.raf) cancelAnimationFrame(game.raf);
  game = {running:false,paused:false,score:0,wave:1,lives:3,targets:[],shots:[],last:0,spawn:0,streak:0,raf:0};
  $("gameScore").textContent = "0000"; $("gameWave").textContent = "01"; $("gameLives").textContent = "03";
  $("gameStart").disabled = false; $("gamePause").disabled = true; $("gamePause").textContent = "PAUSE";
  $("gameStatus").textContent = "Tap START, then tap a glowing target to score.";
  drawGame(0);
}
function startGame() {
  if (game.running) return;
  if (game.lives <= 0) resetGame();
  game.running = true; game.paused = false; game.last = performance.now();
  $("gameStart").disabled = true; $("gamePause").disabled = false;
  $("gameStatus").textContent = "Tap a glowing target, or press FIRE, before it reaches the left edge.";
  game.raf = requestAnimationFrame(gameLoop);
}
function togglePause() {
  if (!game.running) return;
  game.paused = !game.paused; $("gamePause").textContent = game.paused ? "RESUME" : "PAUSE";
  $("gameStatus").textContent = game.paused ? "Game paused." : "Tap a glowing target to fire.";
  if (!game.paused) { game.last = performance.now(); game.raf = requestAnimationFrame(gameLoop); }
}
function fireAt(x,y) {
  if (!game.running || game.paused) return;
  const startX = canvas.width * .11, startY = canvas.height * .5;
  const dx=x-startX, dy=y-startY, length=Math.hypot(dx,dy)||1;
  game.shots.push({x:startX,y:startY,vx:dx/length*780,vy:dy/length*780});
}
function gameLoop(now) {
  if (!game.running || game.paused) return;
  const dt=Math.min(.04,(now-game.last)/1000); game.last=now; game.spawn+=dt;
  if (game.spawn > Math.max(.48,1.35-game.wave*.05)) {
    game.spawn=0; game.targets.push({x:canvas.width+35,y:70+Math.random()*(canvas.height-140),r:22+Math.random()*9,vx:130+game.wave*17,phase:Math.random()*6.28});
  }
  for (const shot of game.shots) { shot.x+=shot.vx*dt; shot.y+=shot.vy*dt; }
  game.shots=game.shots.filter((shot)=>shot.x<canvas.width+30&&shot.y>-30&&shot.y<canvas.height+30);
  for (const target of game.targets) target.x-=target.vx*dt;
  for (let ti=game.targets.length-1;ti>=0;ti--) {
    const target=game.targets[ti];
    const hit=game.shots.findIndex((shot)=>Math.hypot(shot.x-target.x,shot.y-target.y)<target.r+8);
    if (hit>=0) {
      game.shots.splice(hit,1); game.targets.splice(ti,1); game.streak++;
      let points=10+Math.min(20,game.streak-1)*2+Math.min(50,game.wave-1)*3;
      if (window.Lux?.scoreForHit) { try { points=Lux.scoreForHit(game.streak,game.wave); } catch (_) {} }
      game.score+=Number.isFinite(points)?points:10;
      game.wave=1+Math.floor(game.score/180);
      $("gameScore").textContent=String(game.score).padStart(4,"0"); $("gameWave").textContent=String(game.wave).padStart(2,"0");
      $("gameStatus").textContent=`Nice shot · ${game.streak} in a row`;
    } else if (target.x < -target.r) {
      game.targets.splice(ti,1); game.lives--; game.streak=0;
      $("gameLives").textContent=String(Math.max(0,game.lives)).padStart(2,"0");
      if (game.lives<=0) { game.running=false; $("gameStart").disabled=false; $("gamePause").disabled=true; $("gameStatus").textContent=`Round over · final score ${game.score}. Tap START to play again.`; break; }
    }
  }
  drawGame(now);
  if (game.running) game.raf=requestAnimationFrame(gameLoop);
}
function drawGame(now) {
  const w=canvas.width,h=canvas.height;
  const sky=ctx.createLinearGradient(0,0,w,h); sky.addColorStop(0,"#10253a"); sky.addColorStop(1,"#080d16"); ctx.fillStyle=sky; ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="rgba(102,139,255,.11)"; ctx.lineWidth=1;
  for(let i=0;i<8;i++){const y=h*(i+1)/9;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
  for(let i=0;i<12;i++){const x=w*i/11;ctx.beginPath();ctx.moveTo(x,h*.12);ctx.lineTo(x,h*.88);ctx.stroke();}
  ctx.fillStyle="#58e1d5";ctx.shadowColor="#58e1d5";ctx.shadowBlur=18;ctx.beginPath();ctx.moveTo(w*.08,h*.5);ctx.lineTo(w*.14,h*.44);ctx.lineTo(w*.14,h*.56);ctx.closePath();ctx.fill();ctx.shadowBlur=0;
  for(const target of game.targets){const pulse=2*Math.sin((now||0)/180+target.phase);ctx.beginPath();ctx.arc(target.x,target.y,target.r+9+pulse,0,Math.PI*2);ctx.strokeStyle="rgba(255,202,119,.34)";ctx.lineWidth=3;ctx.stroke();ctx.beginPath();ctx.arc(target.x,target.y,target.r,0,Math.PI*2);ctx.fillStyle="#ffca77";ctx.fill();ctx.beginPath();ctx.arc(target.x,target.y,target.r*.46,0,Math.PI*2);ctx.fillStyle="#122238";ctx.fill();ctx.beginPath();ctx.arc(target.x,target.y,4,0,Math.PI*2);ctx.fillStyle="#58e1d5";ctx.fill();}
  ctx.strokeStyle="#ff7189";ctx.lineWidth=3;ctx.shadowColor="#ff7189";ctx.shadowBlur=12;for(const shot of game.shots){ctx.beginPath();ctx.moveTo(shot.x-8,shot.y);ctx.lineTo(shot.x+8,shot.y);ctx.stroke();}ctx.shadowBlur=0;
}
function pointerShoot(event) {
  const box=canvas.getBoundingClientRect();
  fireAt((event.clientX-box.left)*canvas.width/box.width,(event.clientY-box.top)*canvas.height/box.height);
}
canvas.addEventListener("pointerdown",pointerShoot);
$("gameFire").addEventListener("pointerdown",(event)=>{event.preventDefault();fireAt(canvas.width*.88,canvas.height*(.2+Math.random()*.6));});
$("gameStart").addEventListener("click",startGame);
$("gamePause").addEventListener("click",togglePause);
$("gameReset").addEventListener("click",resetGame);
resetGame();
makeGallery(); renderWatch(); setDepthView(depthView); tick(); setInterval(tick,250);
if (location.hash === "#arcade") { showArcadeFullscreen(); } else if (location.hash === "#fullscreen" || location.protocol === "file:") setFullscreen(true);
