// ==========================================
// FILE: frontend/src/lib/scanSound.ts
// PURPOSE: Short beeps for the door scanner.
// ==========================================
let audio: AudioContext | null = null;

// Must be called from a tap, or the browser keeps the sound muted.
export function enableScanSound(): boolean {
  try {
    audio ??= new AudioContext();
    void audio.resume();
    return true;
  } catch {
    return false;
  }
}

// A short high beep for a good ticket, a longer low buzz for a refused one.
export function playScanSound(ok: boolean): void {
  if (!audio) return;
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = ok ? "sine" : "square";
  tone.frequency.value = ok ? 880 : 220;
  volume.gain.value = 0.2;
  tone.connect(volume).connect(audio.destination);
  tone.start();
  tone.stop(audio.currentTime + (ok ? 0.15 : 0.45));
}
// ==========================================
// END OF FILE: frontend/src/lib/scanSound.ts
// ==========================================