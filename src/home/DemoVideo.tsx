import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { Button } from '../components/ui/button';

const media = import.meta.env.BASE_URL + 'showcase/';

export function DemoVideo({ id, label }: { id: string; label: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [visible, setVisible] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [manualPlayback, setManualPlayback] = useState<boolean>();
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const wantsPlayback = manualPlayback ?? !reducedMotion;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updatePreference = () => setReducedMotion(preference.matches);
    preference.addEventListener('change', updatePreference);
    const visibility = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting), { threshold: .2 });
    visibility.observe(video);
    return () => {
      visibility.disconnect();
      preference.removeEventListener('change', updatePreference);
      video.pause();
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    function syncPlayback() {
      if (!video) return;
      if (visible && wantsPlayback && !document.hidden) void video.play().catch(() => {});
      else video.pause();
    }
    syncPlayback();
    document.addEventListener('visibilitychange', syncPlayback);
    return () => document.removeEventListener('visibilitychange', syncPlayback);
  }, [visible, wantsPlayback]);

  const src = media + id + '.mp4';
  return (
    <figure className="demo-video">
      <video ref={videoRef} muted loop playsInline preload="none" width={960} height={540}
        onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        poster={media + id + '-poster.webp'} aria-label={`${label} walkthrough`}>
        <source src={src} type="video/mp4" />
        <a href={src}>Open the {label.toLowerCase()} video</a>
      </video>
      <Button type="button" size="icon" variant="secondary" className="demo-playback"
        aria-label={`${playing ? 'Pause' : 'Play'} ${label} walkthrough`} onClick={() => {
          const video = videoRef.current;
          if (!video) return;
          if (video.paused) {
            setManualPlayback(true);
            void video.play().catch(() => {});
          } else {
            setManualPlayback(false);
            video.pause();
          }
        }}>
        {playing ? <Pause /> : <Play />}
      </Button>
    </figure>
  );
}
