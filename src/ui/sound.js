// Sound effects, and the short message at the top of the game area.
let ac=null,sndAt={};
function beep(name){
  if(muted||NET.applying)return;
  const S={select:[520,.05,'square',.025],order:[330,.07,'triangle',.05],hit:[140,.04,'sawtooth',.02],shot:[700,.05,'triangle',.015],boom:[60,.3,'sawtooth',.09],done:[660,.18,'triangle',.06],alert:[220,.35,'square',.05],no:[110,.12,'square',.04],win:[880,.6,'triangle',.08]}[name];
  const now=performance.now();if(now-(sndAt[name]||0)<90)return;sndAt[name]=now;
  try{
    ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume();
    const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
    o.type=S[2];o.frequency.setValueAtTime(S[0],t);o.frequency.exponentialRampToValueAtTime(name==='done'||name==='win'?S[0]*1.5:S[0]*.6,t+S[1]);
    g.gain.setValueAtTime(S[3],t);g.gain.exponentialRampToValueAtTime(.0001,t+S[1]);
    o.connect(g).connect(ac.destination);o.start(t);o.stop(t+S[1]);
  }catch(e){}
}
function say(s,snd){if(NET.applying){NET.msg=[NET.msg[0]+1,s];return}$('msg').textContent=s;$('msg').style.opacity=1;msgT=2.8;if(snd)beep(snd)}

