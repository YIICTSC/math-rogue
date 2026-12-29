import type {Good,Text} from './content';
import type {Liquid} from './frontierContent';

// A permanent discovery, not a temporary gear buff. The experiment and
// every deliberate cast separately consume finite, existing resources.
export const SPELL_FORMULAS={
  brineGlyph:{name:['潮刻の紋','Brine marking glyph','しおときの もん'],liquid:'brine',material:'ore',
    hint:['弱点を知る敵に小さな魔法攻撃と目印を与える。次の命中を強める。','A small spell on a studied foe leaves a mark for the next hit.','じゃくてんを しった てきに まほうと めじるし。つぎの めいちゅうを つよめる。']},
  resinGlyph:{name:['樹結の紋','Resin binding glyph','じゅけつの もん'],liquid:'resin',material:'herb',
    hint:['弱点を知る敵の移動を止める。直接ダメージは与えず、距離を取る用途。','Stop a studied foe from moving. No direct damage; useful for keeping distance.','じゃくてんを しった てきを あしどめ。ダメージはなく、きょりを とる わざ。']},
} satisfies Record<string,{name:Text;hint:Text;liquid:Liquid;material:Good}>;
export type FormulaId=keyof typeof SPELL_FORMULAS;
export const FORMULA_IDS=Object.keys(SPELL_FORMULAS) as FormulaId[];
export type FormulaRecord=Partial<Record<FormulaId,true>>;
