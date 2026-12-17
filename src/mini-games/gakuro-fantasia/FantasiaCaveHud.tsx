import { caveAction, type CaveStage } from './fantasiaCave';
import './fantasiaCaveHud.css';

type Props = {
  stage: CaveStage;
  position?: { x:number; z:number };
  japanese: boolean;
  onAction: () => void;
};

export function FantasiaCaveHud({stage,position,japanese,onAction}: Props) {
  const t = (ja:string,en:string) => japanese ? ja : en;
  const action = position && caveAction(stage,position);
  const hint = [
    t('東西の水門を開けよう　0/2','Open both sluices · 0/2'),
    t('東の水門へ　1/2','East sluice · 1/2'),
    t('西の水門へ　1/2','West sluice · 1/2'),
    t('奥の祭壇で真珠を手に入れよう','Claim the pearl at the far altar'),
    t('潮光の真珠を入手済み','Tidelight Pearl collected'),
  ][stage];
  const labels = {
    west: t('西の水門を開く','Open west sluice'),
    east: t('東の水門を開く','Open east sluice'),
    reward: t('潮光の真珠を取る','Take Tidelight Pearl'),
  };
  return <aside className="gf-cave-task" data-cave-stage={stage}>
    <span role="status">{hint}</span>
    {action && <button type="button" data-cave-action={action} onClick={onAction}>{labels[action]}</button>}
  </aside>;
}
