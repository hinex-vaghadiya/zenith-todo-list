let audioCtx = null;
let activeNodes = {};

// Helper to initialize Audio Context safely upon user interaction
const initAudio = () => {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
};

// Generates White Noise mathematically
const createWhiteNoiseNode = (ctx) => {
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  
  const whiteNoise = ctx.createBufferSource();
  whiteNoise.buffer = noiseBuffer;
  whiteNoise.loop = true;
  return whiteNoise;
};

// Generates Brown Noise mathematically (deeper, ideal for rain synthesis)
const createBrownNoiseNode = (ctx) => {
  const bufferSize = 2 * ctx.sampleRate;
  const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  let lastOut = 0.0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    // Brown noise integration formula
    output[i] = (lastOut + (0.02 * white)) / 1.02;
    lastOut = output[i];
    output[i] *= 3.5; // Gain compensation
  }
  
  const brownNoise = ctx.createBufferSource();
  brownNoise.buffer = noiseBuffer;
  brownNoise.loop = true;
  return brownNoise;
};

export const sounds = {
  // 1. Play quick completion chime (Pling)
  playPling: () => {
    try {
      initAudio();
      const ctx = audioCtx;
      
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5 Note
      osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.15); // D6 Note
      
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (err) {
      console.warn('[Web Audio] Failed to play pling chime:', err);
    }
  },
  
  // 2. Play level up cyber arpeggio
  playLevelUp: () => {
    try {
      initAudio();
      const ctx = audioCtx;
      const now = ctx.currentTime;
      
      // Cyber Arpeggio: C4 (261.63) -> E4 (329.63) -> G4 (392.00) -> C5 (523.25) -> E5 (659.25)
      const notes = [261.63, 329.63, 392.00, 523.25, 659.25];
      
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.Q.setValueAtTime(5, now);
        
        gain.gain.setValueAtTime(0.12, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.4);
        
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.45);
      });
    } catch (err) {
      console.warn('[Web Audio] Level Up melody failed:', err);
    }
  },
  
  // 3. Manage Ambient Focus Audio Loops
  ambient: {
    start: (type, volume = 0.5) => {
      try {
        initAudio();
        const ctx = audioCtx;
        
        // Stop already playing loop of this type
        if (activeNodes[type]) {
          sounds.ambient.stop(type);
        }
        
        const mainGain = ctx.createGain();
        mainGain.gain.setValueAtTime(volume, ctx.currentTime);
        mainGain.connect(ctx.destination);
        
        if (type === 'white_noise') {
          const source = createWhiteNoiseNode(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(900, ctx.currentTime); // Soften the frequency
          
          source.connect(filter);
          filter.connect(mainGain);
          
          source.start();
          activeNodes[type] = { source, gain: mainGain };
        } 
        else if (type === 'rain') {
          const source = createBrownNoiseNode(ctx);
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(450, ctx.currentTime);
          filter.Q.setValueAtTime(0.7, ctx.currentTime);
          
          // LFO for slow ambient rain rumble
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.type = 'sine';
          lfo.frequency.setValueAtTime(0.15, ctx.currentTime); // Ultra slow rumble
          lfoGain.gain.setValueAtTime(150, ctx.currentTime); // sweep bounds
          
          lfo.connect(lfoGain);
          lfoGain.connect(filter.frequency);
          
          source.connect(filter);
          filter.connect(mainGain);
          
          source.start();
          lfo.start();
          
          activeNodes[type] = { source, lfo, gain: mainGain };
        } 
        else if (type === 'binaural') {
          // Dual oscillators offset by 10Hz to guide deep flow beats
          const oscL = ctx.createOscillator();
          const oscR = ctx.createOscillator();
          
          const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
          
          oscL.type = 'sine';
          oscL.frequency.setValueAtTime(200, ctx.currentTime); // 200 Hz Left
          
          oscR.type = 'sine';
          oscR.frequency.setValueAtTime(210, ctx.currentTime); // 210 Hz Right (gives 10Hz Binaural delta)
          
          if (panL && panR) {
            panL.pan.setValueAtTime(-1, ctx.currentTime);
            panR.pan.setValueAtTime(1, ctx.currentTime);
            
            oscL.connect(panL);
            panL.connect(mainGain);
            
            oscR.connect(panR);
            panR.connect(mainGain);
          } else {
            // Stereo panning fallback
            oscL.connect(mainGain);
            oscR.connect(mainGain);
          }
          
          oscL.start();
          oscR.start();
          
          activeNodes[type] = { oscL, oscR, gain: mainGain };
        }
        
        console.log(`[Audio Synth] Started focusing ambient: "${type}"`);
      } catch (err) {
        console.warn('[Web Audio] Ambient loop launch failed:', err);
      }
    },
    
    stop: (type) => {
      if (activeNodes[type]) {
        try {
          const nodes = activeNodes[type];
          if (nodes.source) nodes.source.stop();
          if (nodes.lfo) nodes.lfo.stop();
          if (nodes.oscL) nodes.oscL.stop();
          if (nodes.oscR) nodes.oscR.stop();
        } catch (err) {}
        delete activeNodes[type];
        console.log(`[Audio Synth] Stopped focusing ambient: "${type}"`);
      }
    },
    
    setVolume: (type, volume) => {
      if (activeNodes[type] && activeNodes[type].gain) {
        activeNodes[type].gain.gain.setValueAtTime(volume, audioCtx.currentTime);
      }
    },
    
    stopAll: () => {
      Object.keys(activeNodes).forEach(type => {
        sounds.ambient.stop(type);
      });
    }
  }
};
