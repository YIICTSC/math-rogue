import React, { type ReactNode } from 'react'

type Props = {
  t: (ja: string, en: string) => string
  objective: string
  hint?: string
  action?: ReactNode
  report?: ReactNode
  essentials?: ReactNode
  children?: ReactNode
}

// Progress and available actions belong to the caller, not the notebook UI.
export function LabIntroduction({ t, objective, hint, action, report, essentials, children }: Props) {
  return <>
    <section data-story-objective="" className="gm-next-task">
      <div>
        <h2>{t('次にやること', 'Next step')}</h2>
        <strong aria-live="polite">{objective}</strong>
        {hint && <p>{hint}</p>}
      </div>
      {action && <div data-story-action="">{action}</div>}
    </section>
    {report && <div data-story-report="">{report}</div>}
    {essentials}
    {children && <details data-story-research="">
      <summary>{t('ほかの研究も見る', 'More research')}</summary>
      <div className="gm-research-options">{children}</div>
    </details>}
    <style>{styles}</style>
  </>
}

const styles = `
.gm-page:has(> .gm-next-task){justify-content:flex-start}
.gm-next-task{
  display:grid;gap:12px;align-items:center;text-align:left;overflow-wrap:anywhere;
  background:#103834;border-left:5px solid var(--sun);border-radius:4px 16px 16px 4px;
  padding:clamp(12px,2vw,20px);box-shadow:0 3px 0 #0f312c66;color:var(--paper)
}
.gm-game .gm-next-task h2{font-size:max(.86em,13px);color:var(--sun);letter-spacing:.05em}
.gm-next-task strong{display:block;font-size:1.18em;line-height:1.35;margin:.16em 0}
.gm-game .gm-next-task p{font-size:max(.92em,14px);font-weight:500;color:#c8ece2}
.gm-next-task [data-story-action] button{width:100%;white-space:normal;min-height:44px}
.gm-page [data-story-research] summary{
  cursor:pointer;padding:11px 14px;min-height:44px;box-sizing:border-box;
  border-radius:12px;background:#123835;color:var(--mint);text-align:left
}
.gm-page [data-story-research] summary:focus-visible{outline:3px solid #46b8ff;outline-offset:2px}
.gm-research-options{display:flex;flex-direction:column;gap:12px;margin-top:12px}
@media(min-width:620px),(min-width:460px) and (max-height:390px){
  .gm-next-task:has([data-story-action]){grid-template-columns:minmax(0,1fr) minmax(132px,32%)}
}
@media(max-height:390px){
  .gm-next-task{gap:8px;padding:8px 10px 11px}
  .gm-page:has(> .gm-next-task){gap:8px}
}
`
