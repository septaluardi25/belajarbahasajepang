import { useSyncExternalStore } from "react";

function findJapaneseVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === "ja-jp") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("ja")) ??
    null
  );
}

export function isJapaneseVoiceAvailable(): boolean {
  return findJapaneseVoice() !== null;
}

export function speakJapanese(text: string, rate = 0.9): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  const voice = findJapaneseVoice();
  if (!voice) {
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ja-JP";
  utterance.voice = voice;
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
  return true;
}

function subscribeVoices(onStoreChange: () => void): () => void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return () => {};
  }
  window.speechSynthesis.addEventListener?.("voiceschanged", onStoreChange);
  return () => {
    window.speechSynthesis.removeEventListener?.("voiceschanged", onStoreChange);
  };
}

export function useJapaneseVoiceAvailable(): boolean {
  return useSyncExternalStore(
    subscribeVoices,
    isJapaneseVoiceAvailable,
    () => false
  );
}
