const watches = [
 {name:"AUREL NOIR",type:"AUREL • AUTOMATIC",desc:"A refined mechanical silhouette with a deep obsidian dial.",label:"LUXTIME",sub:"AUTOMATIC • 100M",theme:"classic"},
 {name:"MERIDIAN BLUE",type:"MERIDIAN • SPORT",desc:"A confident blue sunburst dial inspired by modern sports watches.",label:"MERIDIAN",sub:"CHRONOMETER",theme:"blue"},
 {name:"SKELETON X",type:"SKELETON • TOURBILLON",desc:"An architectural open-work dial with an engineered character.",label:"SKELETON X",sub:"PRECISION • OPEN HEART",theme:"skeleton"},
 {name:"AQUA MARINE",type:"AQUA • OCEAN SERIES",desc:"A living underwater scene with fish drifting around the dial.",label:"AQUA",sub:"OCEAN • 300M",theme:"aqua"},
 {name:"NEO FUTURE",type:"NEO • DIGITAL",desc:"A minimal digital face with a clean, futuristic time display.",label:"N E O",sub:"DIGITAL SYSTEM",theme:"digital"}
];
let selected=0;
const $=id=>document.getElementById(id);
function renderWatch(){
 const w=watches[selected]; $("watchName").textContent=w.name;$("watchType").textContent=w.type;
 $("watchDesc").textContent=w.desc;$("dialLabel").textContent=w.label;$("subLabel").textContent=w.sub;
 $("watch").className="watch "+w.theme;
 $("dial").style.background={
 classic:"radial-gradient(circle at 35% 25%,#344e63,#101c29 54%,#050a10)",
 blue:"radial-gradient(circle at 35% 25%,#4d8ab0,#12365a 55%,#071322)",
 skeleton:"repeating-conic-gradient(#5b6672 0deg 8deg,#18222d 8deg 16deg)",
 aqua:"radial-gradient(circle at 35% 25%,#2b9ca8,#07334b 58%,#03131d)",
 digital:"linear-gradient(145deg,#102a32,#071014)"
 }[w.theme];
 document.querySelectorAll(".fish").forEach(f=>f.style.display=w.theme==="aqua"?"block":"none");
 $("digital").style.display=w.theme==="digital"?"block":"none";
 $("dots").innerHTML=watches.map((_,i)=>`<button aria-label="Select watch ${i+1}" class="${i===selected?'active':''}" onclick="selectWatch(${i})"></button>`).join("");
}
function selectWatch(i){selected=i;renderWatch()}
function buildGallery(){
 $("gallery").innerHTML=watches.map((w,i)=>`<button class="watch-tile" onclick="selectWatch(${i});window.scrollTo({top:200,behavior:'smooth'})"><div class="tile-preview"><div class="mini-dial">${w.theme==="aqua"?"🐠":w.theme==="digital"?"12:45":w.label}</div></div><b>${w.name}</b><small>${w.type}</small></button>`).join("");
}
function tick(){
 const d=new Date(),h=d.getHours(),m=d.getMinutes(),s=d.getSeconds();
 const pad=n=>String(n).padStart(2,"0");
 $("bigTime").textContent=`${pad(h)}:${pad(m)}:${pad(s)}`;
 $("dateText").textContent=d.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"2-digit"}).toUpperCase();
 $("hourHand").style.transform=`translateX(-50%) rotate(${(h%12)*30+m*.5}deg)`;
 $("minuteHand").style.transform=`translateX(-50%) rotate(${m*6+s*.1}deg)`;
 $("secondHand").style.transform=`translateX(-50%) rotate(${s*6}deg)`;
 $("digital").textContent=`${pad(h)}:${pad(m)}`;
}
function setAlarm(){
 const [h,m]=$("alarmTime").value.split(":").map(Number);
 const label=$("alarmLabel").value.trim()||"Your reminder";
 if(!Number.isInteger(h)||!Number.isInteger(m)){alert("Choose a valid time.");return;}
 if(window.Lux){Lux.scheduleAlarm(h,m,label);$("assistantMessage").textContent=`Your simulated call reminder is set for ${$("alarmTime").value}.`;}
 else {alert("Alarm scheduling is available in the installed Android app.");}
}
function sayHello(){
 const phrase="Hello. This is LUXTIME, your personal time assistant. How can I help you today?";
 if(window.Lux) Lux.speak(phrase); else speechSynthesis.speak(new SpeechSynthesisUtterance(phrase));
 $("assistantMessage").textContent=phrase;
}
function startVoice(){
 $("heard").textContent="Listening…";
 if(window.Lux){Lux.startVoiceRecognition();}
 else if("webkitSpeechRecognition" in window || "SpeechRecognition" in window){
  const R=window.SpeechRecognition||window.webkitSpeechRecognition,r=new R();r.onresult=e=>voiceResult(e.results[0][0].transcript);r.onerror=()=>voiceResult("I couldn't hear that. Try again.");r.start();
 } else {$("heard").textContent="Speech recognition is not available in this browser.";}
}
function voiceResult(text){
 $("heard").textContent=`You said: ${text}`;
 const t=text.toLowerCase();
 let answer;
 if(t.includes("hello")||t.includes("hi")) answer="Hello there. LUXTIME is listening. Would you like the time or a reminder?";
 else if(t.includes("time")) answer=`The current time is ${new Date().toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}.`;
 else if(t.includes("wake")||t.includes("alarm")) answer="You can set your wake-up call using the reminder panel below.";
 else answer="I heard you. I can tell you the time, greet you, or help you set a reminder.";
 $("assistantMessage").textContent=answer;
 if(window.Lux)Lux.speak(answer);else speechSynthesis.speak(new SpeechSynthesisUtterance(answer));
}
renderWatch();buildGallery();tick();setInterval(tick,250);
