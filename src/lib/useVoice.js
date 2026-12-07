import { useCallback, useEffect, useRef, useState } from "react";

// Voz da Luna: reconhecimento de fala do navegador + síntese de voz.
export default function useVoice() {
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const recRef = useRef(null);
  const mutedRef = useRef(false);
  mutedRef.current = muted;

  const supported =
    typeof window !== "undefined" &&
    !!(window.SpeechRecognition || window.webkitSpeechRecognition);

  const stopListening = useCallback(() => {
    try { recRef.current?.stop(); } catch { /* já parado */ }
    setListening(false);
  }, []);

  const start = useCallback((onFinal) => {
    if (!supported || listening) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "pt-BR";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    rec.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript;
      if (text) onFinal?.(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    try { rec.start(); } catch { setListening(false); }
  }, [supported, listening]);

  const cancel = useCallback(() => {
    try { recRef.current?.abort(); } catch { /* ignora */ }
    setListening(false);
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text) => {
    if (mutedRef.current || !text || typeof window === "undefined" || !window.speechSynthesis) return;
    const clean = String(text).replace(/[*_#>`]/g, "").slice(0, 600);
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = "pt-BR";
    utter.rate = 1.03;
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith("pt"));
    if (voice) utter.voice = voice;
    utter.onstart = () => setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  }, []);

  useEffect(() => () => {
    try { recRef.current?.abort(); } catch { /* ignora */ }
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
  }, []);

  return { supported, listening, speaking, muted, setMuted, start, stopListening, speak, cancel };
}