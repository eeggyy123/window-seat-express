// Render the complete waltz into memory once. Playback needs no streaming or JS timer.
(() => {
  const button = document.getElementById('sound');
  const Context = window.AudioContext || window.webkitAudioContext;
  const Offline = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Context || !Offline) {
    const audio = new Audio('assets/birthday.wav');
    audio.loop = true;
    audio.volume = .6;
    let muted = false;
    const tryPlay = () => { if (!muted) audio.play().catch(() => {}); };
    audio.onplaying = () => label(true);
    audio.onpause = () => label(false);
    button.onclick = () => { muted = !audio.paused; if (muted) audio.pause(); else tryPlay(); };
    document.addEventListener('click', e => { if (!button.contains(e.target)) tryPlay(); });
    document.addEventListener('WeixinJSBridgeReady', tryPlay);
    tryPlay();
    return;
  }
  const ctx = new Context();
  let source, muted = false;
  function label(active) {
    button.setAttribute('aria-pressed', String(active));
    button.querySelector('span').textContent = active ? '关闭声音' : '开启声音';
  }
  function update() { label(!muted && !!source && ctx.state === 'running'); }
  function wake() { if (!muted && ctx.state !== 'running') ctx.resume().catch(update); }
  ctx.onstatechange = update;
  let wasPlaying;
  button.onpointerdown = button.onkeydown = () => { wasPlaying = button.getAttribute('aria-pressed') === 'true'; };
  button.onclick = () => {
    muted = wasPlaying ?? (button.getAttribute('aria-pressed') === 'true');
    wasPlaying = undefined;
    if (muted) ctx.suspend().catch(update); else wake();
    update();
  };
  for (const event of ['touchend','click','keydown']) {
    document.addEventListener(event, e => { if (!button.contains(e.target)) wake(); }, {passive:true});
  }
  document.addEventListener('WeixinJSBridgeReady', wake);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  wake();
  const rate = 24000, beat = .61, start = 1.85;
  const offline = new Offline(2, Math.ceil(rate * (start + 49 * beat + 1.2)), rate);
  const piano = offline.createPeriodicWave(new Float32Array(5), new Float32Array([0,1,.34,.14,.055]));
  const chime = offline.createPeriodicWave(new Float32Array(7), new Float32Array([0,1,.14,0,.19,0,.07]));
  const output = offline.createGain();
  output.gain.value = .62;
  output.connect(offline.destination);
  const echo = offline.createDelay(), wet = offline.createGain();
  echo.delayTime.value = .157; wet.gain.value = .13;
  output.connect(echo); echo.connect(wet); wet.connect(offline.destination);
  function note(at, pitch, duration, level, bell = false) {
    const osc = offline.createOscillator(), env = offline.createGain();
    osc.setPeriodicWave(bell ? chime : piano);
    osc.frequency.value = 440 * 2 ** ((pitch-69)/12);
    env.gain.setValueAtTime(.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at+.009);
    env.gain.exponentialRampToValueAtTime(level*.24, at+duration);
    env.gain.exponentialRampToValueAtTime(.0001, at+duration+.8);
    osc.connect(env); env.connect(output); osc.start(at); osc.stop(at+duration+.81);
  }
  const melody = [67,67,69,67,72,71,67,67,69,67,74,72,67,67,79,76,72,71,69,77,77,76,72,74,72];
  const beats = [.75,.25,1,1,1,2,.75,.25,1,1,1,2,.75,.25,1,1,1,1,1,.75,.25,1,1,1,2];
  const chords = [[48,55,64],[43,59,65],[43,55,62],[48,55,64],[48,55,64],[53,57,65],[43,59,65],[48,55,64]];
  [60,64,67,72].forEach((n,i)=>note(.018+i*.38,n,.8,.18));
  for(let pass=0;pass<2;pass++){
    const section = start + pass*24*beat;
    let t = section;
    melody.forEach((n,i)=>{
      note(t,n,beats[i]*beat*.88,.30);
      if(pass || [4,10,14,24].includes(i)) note(t+.018,n+12,.5,.08,true);
      t+=beats[i]*beat;
    });
    chords.forEach((chord,bar)=>chord.forEach((n,j)=>note(section+(1+bar*3+j)*beat,n,.76,.105)));
  }
  offline.oncomplete = event => {
    source = ctx.createBufferSource();
    source.buffer = event.renderedBuffer;
    source.loop = true;
    source.connect(ctx.destination);
    source.start();
    update();
  };
  offline.startRendering();
})();