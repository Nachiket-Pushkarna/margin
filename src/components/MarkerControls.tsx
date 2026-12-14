import { Icon } from './Icon';

interface Props {
  enabled: boolean;
  sound: boolean;
  onToggle: () => void;
  onSound: () => void;
}

export function MarkerControls({ enabled, sound, onToggle, onSound }: Props) {
  return (
    <div className="marker-controls" role="group" aria-label="Highlighter">
      <button type="button" className="tool marker-toggle" aria-label="Draw with highlighter"
        title={enabled ? 'Exit highlighter mode (Esc)' : 'Draw with highlighter'}
        aria-pressed={enabled} onClick={onToggle}><Icon name="pen" /></button>
      {enabled && <button type="button" className="tool marker-sound" aria-label="Highlighter sound"
        title={sound ? 'Mute highlighter sound' : 'Enable highlighter sound'}
        aria-pressed={sound} onClick={onSound}><Icon name={sound ? 'sound' : 'mute'} /></button>}
    </div>
  );
}
