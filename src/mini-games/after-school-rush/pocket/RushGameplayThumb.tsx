import { getRushGameplayThumb } from './gameplayThumbs';
import './rushGameplayThumb.css';
export function RushGameplayThumb({ id, opening=false }: { id: string; opening?: boolean }) {
  const src=getRushGameplayThumb(id);
  if(!src)return null;
  return <span className="asr-game-thumb-frame" data-rush-media={id}>
    <img className="asr-game-thumb" src={src} alt="" decoding="async" loading={opening?'eager':'lazy'} width={256} height={128}/>
  </span>;
}
