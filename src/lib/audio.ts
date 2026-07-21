// Direct Web Audio API audio synthesis for sound effects and gentle background music loops
// Perfect for offline execution, completely self-contained.

let audioCtx: AudioContext | null = null;
let bgMusicInterval: any = null;
let bgMusicGainNode: GainNode | null = null;
let currentTempo = 110; // BPM

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

export function playSound(type: 'correct' | 'incorrect' | 'click' | 'shuffle' | 'complete' | 'tick' | 'alarm', enabled: boolean, volume = 0.5) {
  if (!enabled) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(volume * 0.4, ctx.currentTime);
    masterGain.connect(ctx.destination);

    if (type === 'click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.08);
      
      gain.gain.setValueAtTime(0.8, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } 
    else if (type === 'shuffle') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.2);
      
      gain.gain.setValueAtTime(0.5, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    }
    else if (type === 'correct') {
      // Sweets arpeggio: C5 -> E5 -> G5 -> C6
      const notes = [523.25, 659.25, 783.99, 1046.50];
      notes.forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + index * 0.06);
        
        gain.gain.setValueAtTime(0, ctx.currentTime + index * 0.06);
        gain.gain.linearRampToValueAtTime(0.4, ctx.currentTime + index * 0.06 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + index * 0.06 + 0.25);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(ctx.currentTime + index * 0.06);
        osc.stop(ctx.currentTime + index * 0.06 + 0.35);
      });

      // Clapping sound: multiple short bursts of bandpass-filtered noise mimicking applause
      const clapCount = 5;
      for (let i = 0; i < clapCount; i++) {
        const time = ctx.currentTime + i * 0.12 + Math.random() * 0.03;
        const duration = 0.09 + Math.random() * 0.04;

        // Create white noise buffer
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let j = 0; j < bufferSize; j++) {
          data[j] = Math.random() * 2 - 1;
        }

        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1100 + Math.random() * 300;
        filter.Q.value = 3.5;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.7, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        noise.start(time);
        noise.stop(time + duration);
      }
    } 
    else if (type === 'incorrect') {
      // Realistic Crow "Caw, Caw" sound: 2 raspy, nasal repetitions
      for (let r = 0; r < 2; r++) {
        const startTime = ctx.currentTime + r * 0.42;
        const duration = 0.32;

        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(560, startTime);
        osc.frequency.linearRampToValueAtTime(430, startTime + duration);

        // Modulation oscillator for the growling/raspy FM effect (crow grit)
        const modOsc = ctx.createOscillator();
        modOsc.type = 'sawtooth';
        modOsc.frequency.value = 42; 
        
        const modGain = ctx.createGain();
        modGain.gain.value = 130; 

        // Bandpass filter to create nasal, vocalic crow timbre
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1050, startTime);
        filter.frequency.linearRampToValueAtTime(900, startTime + duration);
        filter.Q.value = 1.8;

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(0.8, startTime + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

        modOsc.connect(modGain);
        modGain.connect(osc.frequency);
        
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(masterGain);

        modOsc.start(startTime);
        osc.start(startTime);
        
        modOsc.stop(startTime + duration);
        osc.stop(startTime + duration);
      }
    }
    else if (type === 'complete') {
      // Happy fanfare
      const chords = [
        [261.63, 329.63, 392.00], // C major
        [349.23, 440.00, 523.25], // F major
        [392.00, 493.88, 587.33], // G major
        [523.25, 659.25, 783.99, 1046.50] // C major oct
      ];
      chords.forEach((chord, chordIdx) => {
        const startTime = ctx.currentTime + chordIdx * 0.2;
        const duration = chordIdx === 3 ? 0.8 : 0.18;
        chord.forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, startTime);
          
          gain.gain.setValueAtTime(0, startTime);
          gain.gain.linearRampToValueAtTime(0.3, startTime + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

          osc.connect(gain);
          gain.connect(masterGain);
          osc.start(startTime);
          osc.stop(startTime + duration + 0.05);
        });
      });
    }
    else if (type === 'tick') {
      // Tiny mechanical click
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1500, ctx.currentTime);
      
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.03);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    }
    else if (type === 'alarm') {
      // Retro ringing sound
      for (let i = 0; i < 4; i++) {
        const time = ctx.currentTime + i * 0.15;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(880, time);
        osc.frequency.linearRampToValueAtTime(440, time + 0.1);
        
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.5, time + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(time);
        osc.stop(time + 0.15);
      }
    }
  } catch (e) {
    console.warn('Audio synthesis failed to play:', e);
  }
}

// Background music generator - A cozy, light-hearted pentatonic sequence playing slow notes.
export function startBackgroundMusic(enabled: boolean, volume = 0.3) {
  stopBackgroundMusic();
  if (!enabled) return;

  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    bgMusicGainNode = ctx.createGain();
    bgMusicGainNode.gain.setValueAtTime(volume * 0.12, ctx.currentTime);
    bgMusicGainNode.connect(ctx.destination);

    // Pentatonic scale in F major: F4, G4, A4, C5, D5, F5
    const scale = [349.23, 392.00, 440.00, 523.25, 587.33, 698.46];
    const bass = [174.61, 220.00, 196.00, 130.81]; // F3, A3, G3, C3
    
    let step = 0;

    const playNote = () => {
      const time = ctx.currentTime;
      
      // Play a soft pad melody on 1st, 3rd beat
      if (step % 2 === 0) {
        const freqIdx = Math.floor(Math.sin(step * 0.5) * 2.5 + 3);
        const freq = scale[freqIdx % scale.length];
        
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, time);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(800, time);

        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.4, time + 0.5); // Soft attack
        gain.gain.exponentialRampToValueAtTime(0.001, time + 2.5); // Long decay

        osc.connect(filter);
        filter.connect(gain);
        if (bgMusicGainNode) {
          gain.connect(bgMusicGainNode);
        }

        osc.start(time);
        osc.stop(time + 2.6);
      }

      // Play soft warm bass note on 1st beat of bar (every 4 steps)
      if (step % 4 === 0) {
        const bassFreq = bass[(step / 4) % bass.length];
        const oscBass = ctx.createOscillator();
        const gainBass = ctx.createGain();

        oscBass.type = 'sine';
        oscBass.frequency.setValueAtTime(bassFreq, time);

        gainBass.gain.setValueAtTime(0, time);
        gainBass.gain.linearRampToValueAtTime(0.5, time + 0.2);
        gainBass.gain.exponentialRampToValueAtTime(0.001, time + 3.0);

        oscBass.connect(gainBass);
        if (bgMusicGainNode) {
          gainBass.connect(bgMusicGainNode);
        }

        oscBass.start(time);
        oscBass.stop(time + 3.1);
      }

      step++;
    };

    // Play every 1.5 seconds (BPM 80)
    bgMusicInterval = setInterval(playNote, 1500);
    // Trigger first note immediately
    playNote();

  } catch (e) {
    console.warn('Could not start background music:', e);
  }
}

export function updateMusicVolume(volume: number) {
  if (bgMusicGainNode) {
    try {
      const ctx = getAudioContext();
      const targetVolume = volume * 0.12;
      bgMusicGainNode.gain.setTargetAtTime(targetVolume, ctx ? ctx.currentTime : 0, 0.1);
    } catch (e) {}
  }
}

export function stopBackgroundMusic() {
  if (bgMusicInterval) {
    clearInterval(bgMusicInterval);
    bgMusicInterval = null;
  }
  if (bgMusicGainNode) {
    try {
      bgMusicGainNode.disconnect();
    } catch (e) {}
    bgMusicGainNode = null;
  }
}
