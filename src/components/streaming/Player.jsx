import React, { useRef, useState, useEffect, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, Maximize, Settings, SkipForward, RotateCcw, PictureInPicture } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Player({ src, poster, title, onNext, onProgress, startAt = 0, durationHint }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [current, setCurrent] = useState(startAt || 0);
  const [duration, setDuration] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [quality] = useState("Auto");
  const hideTimer = useRef(null);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) { v.play(); } else { v.pause(); }
  }, []);

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const onSeek = (e) => {
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = (e.clientX - rect.left) / rect.width;
    v.currentTime = ratio * duration;
  };

  const setVol = (val) => {
    const v = videoRef.current;
    if (!v) return;
    v.volume = val;
    setVolume(val);
    setMuted(val === 0);
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.();
      setFullscreen(true);
    } else {
      document.exitFullscreen?.();
      setFullscreen(false);
    }
  };

  const togglePip = async () => {
    const v = videoRef.current;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v?.requestPictureInPicture();
    } catch (e) {}
  };

  const restart = () => {
    const v = videoRef.current;
    if (v) { v.currentTime = 0; v.play(); }
  };

  const fmt = (s) => {
    if (!s || isNaN(s)) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  const showControlsTemp = () => {
    setShowControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      if (playing) setShowControls(false);
    }, 3500);
  };

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const onTime = () => {
      setCurrent(v.currentTime);
      onProgress?.(v.currentTime, v.duration);
    };
    const onMeta = () => setDuration(v.duration);
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);
    const onEnd = () => { setPlaying(false); onNext?.(); };
    v.addEventListener("timeupdate", onTime);
    v.addEventListener("loadedmetadata", onMeta);
    v.addEventListener("play", onPlay);
    v.addEventListener("pause", onPause);
    v.addEventListener("ended", onEnd);
    return () => {
      v.removeEventListener("timeupdate", onTime);
      v.removeEventListener("loadedmetadata", onMeta);
      v.removeEventListener("play", onPlay);
      v.removeEventListener("pause", onPause);
      v.removeEventListener("ended", onEnd);
    };
  }, [onNext, onProgress]);

  useEffect(() => {
    const v = videoRef.current;
    if (v) v.playbackRate = speed;
  }, [speed]);

  useEffect(() => {
    showControlsTemp();
  }, [playing]);

  const progress = duration ? (current / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={showControlsTemp}
      className="relative w-full aspect-video bg-black rounded-xl overflow-hidden group select-none"
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        className="w-full h-full object-contain"
        onClick={togglePlay}
        playsInline
      />

      {showControls && (
        <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
          <div className="pointer-events-auto bg-black/60 p-4">
            <p className="text-white font-medium truncate">{title}</p>
          </div>

          <div className="pointer-events-auto bg-black/70 p-3 sm:p-4">
            {/* progress bar */}
            <div className="flex items-center gap-3 text-white text-xs mb-2">
              <span className="tabular-nums">{fmt(current)}</span>
              <div
                className="flex-1 h-1.5 rounded-full bg-white/20 cursor-pointer relative group/bar"
                onClick={onSeek}
              >
                <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${progress}%` }} />
                <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary opacity-0 group-hover/bar:opacity-100 transition-opacity" style={{ left: `calc(${progress}% - 6px)` }} />
              </div>
              <span className="tabular-nums">{fmt(duration)}</span>
            </div>

            <div className="flex items-center gap-2 sm:gap-4 text-white">
              <button onClick={togglePlay} className="p-2 hover:text-primary transition-colors" aria-label={playing ? "Pausar" : "Play"}>
                {playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6" fill="currentColor" />}
              </button>
              <button onClick={restart} className="p-2 hover:text-primary transition-colors" aria-label="Reiniciar">
                <RotateCcw className="w-5 h-5" />
              </button>
              {onNext && (
                <button onClick={onNext} className="p-2 hover:text-primary transition-colors" aria-label="Próximo">
                  <SkipForward className="w-5 h-5" />
                </button>
              )}
              <div className="flex items-center gap-1 group/vol">
                <button onClick={toggleMute} className="p-2 hover:text-primary transition-colors" aria-label="Mudo">
                  {muted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  onChange={(e) => setVol(parseFloat(e.target.value))}
                  className="w-0 group-hover/vol:w-20 transition-all accent-primary"
                />
              </div>

              <div className="ml-auto flex items-center gap-1 sm:gap-2 relative">
                <button onClick={() => setShowSettings((s) => !s)} className="p-2 hover:text-primary transition-colors" aria-label="Configurações">
                  <Settings className="w-5 h-5" />
                </button>
                <button onClick={togglePip} className="p-2 hover:text-primary transition-colors hidden sm:block" aria-label="Picture in Picture">
                  <PictureInPicture className="w-5 h-5" />
                </button>
                <button onClick={toggleFullscreen} className="p-2 hover:text-primary transition-colors" aria-label="Tela cheia">
                  <Maximize className="w-5 h-5" />
                </button>

                {showSettings && (
                  <div className="absolute bottom-12 right-0 w-44 rounded-lg border border-border bg-popover p-3 text-sm shadow-pop">
                    <div className="mb-2">
                      <p className="text-xs text-muted-foreground mb-1">Velocidade</p>
                      <div className="flex flex-wrap gap-1">
                        {[0.5, 1, 1.5, 2].map((s) => (
                          <button
                            key={s}
                            onClick={() => setSpeed(s)}
                            className={cn("px-2 py-1 rounded text-xs", speed === s ? "bg-primary text-white" : "bg-secondary hover:bg-secondary/80")}
                          >
                            {s}x
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground mb-1">Qualidade</p>
                      <p className="text-xs px-2 py-1 rounded bg-secondary">{quality}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {!playing && (
        <button onClick={togglePlay} className="absolute inset-0 flex items-center justify-center" aria-label="Play">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Play className="ml-1 w-7 h-7" fill="currentColor" />
          </span>
        </button>
      )}
    </div>
  );
}