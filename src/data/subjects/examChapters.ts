import { GameMode } from '../../types';
import type { professionalConcepts } from './professionalConcepts';

type Section = { mode: GameMode; topic: string; scenario: string; answerIndex: number; calculations?: boolean };
type ExamChapter = { mode: keyof typeof professionalConcepts; sections: [Section, Section] };

export const examChapters: ExamChapter[] = [
  { mode: GameMode.PRO_PHARM_CHEM, sections: [
    { mode: GameMode.PRO_PHARM_CHEM_A, topic: '溶液の性質', scenario: '少量の酸を加えても液のpHをほぼ一定に保ちたい。', answerIndex: 0 },
    { mode: GameMode.PRO_PHARM_CHEM_B, topic: '生体分子', scenario: '反応の活性化エネルギーを低下させる生体触媒を調べた。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_PHARM_EPID, sections: [
    { mode: GameMode.PRO_PHARM_EPID_A, topic: '疫学指標', scenario: '調査日に病気を持つ人数を調査対象者総数で割った。', answerIndex: 1 },
    { mode: GameMode.PRO_PHARM_EPID_B, topic: '予防の段階', scenario: '健診で異常を早期に見つけ治療につなげた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_PHARM_ACTION, sections: [
    { mode: GameMode.PRO_PHARM_ACTION_A, topic: '受容体と作用', scenario: '受容体に結合し生理活性物質と同様の反応を引き起こした。', answerIndex: 0 },
    { mode: GameMode.PRO_PHARM_ACTION_B, topic: '病態と検査', scenario: '血液検査でヘモグロビン濃度の低下が確認された。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_PHARM_PK, sections: [
    { mode: GameMode.PRO_PHARM_PK_A, topic: '吸収と分布', scenario: '経口投与した薬が全身に届く前に肝臓で代謝された。', answerIndex: 0 },
    { mode: GameMode.PRO_PHARM_PK_B, topic: '消失と反復投与', scenario: '血中濃度が一定の割合で低下し、80から40になるまでの時間を求めた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_PHARM_FORM, sections: [
    { mode: GameMode.PRO_PHARM_FORM_A, topic: '錠剤の放出設計', scenario: '胃では溶けず腸で溶ける被膜を用いた。', answerIndex: 1 },
    { mode: GameMode.PRO_PHARM_FORM_B, topic: '液状製剤と坐剤', scenario: '混ざりにくい油と水を、一方を微細な液滴にして分散させた。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_PHARM_ETHIC, sections: [
    { mode: GameMode.PRO_PHARM_ETHIC_A, topic: '患者の権利', scenario: '業務で知った患者の病歴を無関係な人に話さない。', answerIndex: 0 },
    { mode: GameMode.PRO_PHARM_ETHIC_B, topic: '開発と市販後', scenario: '承認申請の資料を得る目的で人を対象に試験を行った。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_PHARM_RX, sections: [
    { mode: GameMode.PRO_PHARM_RX_A, topic: '処方監査と記録', scenario: '処方箋に併用の疑問が残る。調剤前に処方医に問い合わせた。', answerIndex: 0 },
    { mode: GameMode.PRO_PHARM_RX_B, topic: '包装と調剤確認', scenario: '朝食後の三種類を同じ一袋にまとめた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_PHARM_SAFE, sections: [
    { mode: GameMode.PRO_PHARM_SAFE_A, topic: '副作用と併用', scenario: '商品名が異なる二つの薬に同一の有効成分が含まれ、一緒に使用した。', answerIndex: 2 },
    { mode: GameMode.PRO_PHARM_SAFE_B, topic: '購入者への支援', scenario: '販売を見合わせて医療機関で診てもらうよう促した。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_PHARM_BODY, sections: [
    { mode: GameMode.PRO_PHARM_BODY_A, topic: '消化と代謝', scenario: '胆汁を生成する臓器を説明する。', answerIndex: 1 },
    { mode: GameMode.PRO_PHARM_BODY_B, topic: '排泄と呼吸', scenario: '肺の中で毛細血管と気体を交換する袋を示す。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_PHARM_DRUG, sections: [
    { mode: GameMode.PRO_PHARM_DRUG_A, topic: '発熱とせき', scenario: '添付文書で発熱と頭痛の両方に関係する働きを探した。', answerIndex: 0 },
    { mode: GameMode.PRO_PHARM_DRUG_B, topic: 'たんと胃酸', scenario: '胃の中で酸を中和する作用を示す分類を選ぶ。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_PHARM_OTC, sections: [
    { mode: GameMode.PRO_PHARM_OTC_A, topic: 'リスク区分', scenario: '外箱に枠で囲まれた数字の2がある。', answerIndex: 1 },
    { mode: GameMode.PRO_PHARM_OTC_B, topic: '販売者と業態', scenario: '一般用医薬品を店舗で販売する許可を持ち、調剤を行えない業態を選ぶ。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_PHARM_LABEL, sections: [
    { mode: GameMode.PRO_PHARM_LABEL_A, topic: '禁忌・相談と効能', scenario: '服用前に専門家に確認すべき持病の記載を探す。', answerIndex: 1 },
    { mode: GameMode.PRO_PHARM_LABEL_B, topic: '用量・成分と保管', scenario: '別の商品と有効成分の量を比較したい。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_PHARM_REPORT, sections: [
    { mode: GameMode.PRO_PHARM_REPORT_A, topic: '安全性情報の種類', scenario: '青色の用紙で迅速な注意喚起が届いた。', answerIndex: 1 },
    { mode: GameMode.PRO_PHARM_REPORT_B, topic: '救済と報告', scenario: '適正使用による副作用で入院を要した患者が医療費の給付を申請したい。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_HEALTH_DR, sections: [
    { mode: GameMode.PRO_HEALTH_DR_A, topic: '問診と病歴', scenario: '問診で十年前に完治した病気を聞いた。', answerIndex: 2 },
    { mode: GameMode.PRO_HEALTH_DR_B, topic: '診断と意思決定', scenario: '治療方針を決める前に別の医師の意見も求めた。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_HEALTH_NURSE, sections: [
    { mode: GameMode.PRO_HEALTH_NURSE_A, topic: '看護過程', scenario: '実施後に目標をどこまで達成したか検討した。', answerIndex: 2 },
    { mode: GameMode.PRO_HEALTH_NURSE_B, topic: '地域保健活動', scenario: '地域ごとの統計と住民の声から健康課題を抽出した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_HEALTH_DENT, sections: [
    { mode: GameMode.PRO_HEALTH_DENT_A, topic: '歯周組織と付着物', scenario: '歯の表面に付着したプラークが石灰化した。', answerIndex: 1 },
    { mode: GameMode.PRO_HEALTH_DENT_B, topic: '歯周処置と補綴', scenario: '専門の器具で歯石を除去した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_HEALTH_LAB, sections: [
    { mode: GameMode.PRO_HEALTH_LAB_A, topic: '生体信号とX線', scenario: '多方向からのX線データで断層像を作成した。', answerIndex: 2 },
    { mode: GameMode.PRO_HEALTH_LAB_B, topic: '画像診断と血液浄化', scenario: '強い磁場と電波で断層像を得た。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_HEALTH_REHAB, sections: [
    { mode: GameMode.PRO_HEALTH_REHAB_A, topic: '運動機能の評価', scenario: '膝が伸びる角度と曲がる角度を測定した。', answerIndex: 0 },
    { mode: GameMode.PRO_HEALTH_REHAB_B, topic: '生活・言語・摂食', scenario: '握力が弱くても食事ができるよう太い柄のスプーンを用意した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_HEALTH_CARE, sections: [
    { mode: GameMode.PRO_HEALTH_CARE_A, topic: '尊厳と自立・移乗', scenario: '本人ができる着替えの工程は任せ、難しい部分だけ支援した。', answerIndex: 1 },
    { mode: GameMode.PRO_HEALTH_CARE_B, topic: '体位・清潔と用具', scenario: '入浴が難しく、温かいタオルで体を拭いた。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_HEALTH_SOCIAL, sections: [
    { mode: GameMode.PRO_HEALTH_SOCIAL_A, topic: '相談援助と権利擁護', scenario: '相談窓口に来られない人の生活の場に出向いて支援につなげた。', answerIndex: 0 },
    { mode: GameMode.PRO_HEALTH_SOCIAL_B, topic: '支援者と当事者', scenario: '同じ経験をした当事者同士で支え合った。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_FOOD_HACCP, sections: [
    { mode: GameMode.PRO_FOOD_HACCP_A, topic: '危害分析と管理基準', scenario: '危害を防ぐために加熱工程を特に管理すべき工程と定めた。', answerIndex: 1 },
    { mode: GameMode.PRO_FOOD_HACCP_B, topic: '監視・逸脱対応・検証', scenario: '管理基準を外れた製品を隔離し工程の不具合に対処した。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_FOOD_HYGIENE, sections: [
    { mode: GameMode.PRO_FOOD_HYGIENE_A, topic: '汚染防止と洗浄', scenario: '生肉に使った包丁を洗わずにサラダに使い汚染が移った。', answerIndex: 0 },
    { mode: GameMode.PRO_FOOD_HYGIENE_B, topic: '消毒・入荷・保管', scenario: '納入された食材の温度と包装の状態を確かめた。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_FOOD_HAZARD, sections: [
    { mode: GameMode.PRO_FOOD_HAZARD_A, topic: '三種の危害要因', scenario: '包装の破片が食品に混入した。', answerIndex: 0 },
    { mode: GameMode.PRO_FOOD_HAZARD_B, topic: '追跡と自主回収', scenario: '出荷記録から特定原料を使った製品の納入先をたどった。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_FOOD_LABEL, sections: [
    { mode: GameMode.PRO_FOOD_LABEL_A, topic: '期限と原材料', scenario: '未開封で表示どおり保存した場合に、おいしく食べられる期限を示す。', answerIndex: 1 },
    { mode: GameMode.PRO_FOOD_LABEL_B, topic: '内容量とアレルギー', scenario: '共用の製造ラインを通じ、意図せずアレルゲンが混入した。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_FOOD_COOK, sections: [
    { mode: GameMode.PRO_FOOD_COOK_A, topic: 'でんぷん・乳化・焼色', scenario: '片栗粉に水を加えて加熱するととろみが付いた。', answerIndex: 0 },
    { mode: GameMode.PRO_FOOD_COOK_B, topic: '浸透・凝固・褐変', scenario: '切ったリンゴの表面が加熱せずに茶色になった。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_FOOD_DIET, sections: [
    { mode: GameMode.PRO_FOOD_DIET_A, topic: '発注量と平均値', scenario: '各献立の提供人数を重みにして平均を求めた。', answerIndex: 2, calculations: true },
    { mode: GameMode.PRO_FOOD_DIET_B, topic: '食数と栄養評価', scenario: '献立の改善に向け利用者の好き嫌いを調べた。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_FOOD_BAKE, sections: [
    { mode: GameMode.PRO_FOOD_BAKE_A, topic: '生地・泡・糖の加熱', scenario: '卵白を泡立ててきめ細かい泡を作った。', answerIndex: 1 },
    { mode: GameMode.PRO_FOOD_BAKE_B, topic: '温度調整と配合', scenario: '小麦粉を100とし他の材料の重量比を表した。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_FOOD_LAW, sections: [
    { mode: GameMode.PRO_FOOD_LAW_A, topic: '衛生と表示の法律', scenario: '加工食品の表示基準の根拠法を調べた。', answerIndex: 1 },
    { mode: GameMode.PRO_FOOD_LAW_B, topic: '行政とリスク評価', scenario: '食品のリスクを科学的に評価する内閣府の機関を選ぶ。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_ELEC_CIRCUIT, sections: [
    { mode: GameMode.PRO_ELEC_CIRCUIT_A, topic: '直流回路と抵抗', scenario: '電圧を一定に保ち、値を倍にすると電流が半分になる量を選ぶ。', answerIndex: 2, calculations: true },
    { mode: GameMode.PRO_ELEC_CIRCUIT_B, topic: '電力・電力量と交流', scenario: '電力計の記録から一か月の使用量をkWhで求めた。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_ELEC_WIRE, sections: [
    { mode: GameMode.PRO_ELEC_WIRE_A, topic: '遮断と接続', scenario: '漏れ電流を検出し回路を遮断する機器を選ぶ。', answerIndex: 1 },
    { mode: GameMode.PRO_ELEC_WIRE_B, topic: 'ボックスと開閉器', scenario: '階段の上下二か所から同じ照明を操作するため対で使用する。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_ELEC_TEST, sections: [
    { mode: GameMode.PRO_ELEC_TEST_A, topic: '測定器の選択', scenario: '絶縁状態をMΩ単位で評価するための専用機器を選ぶ。', answerIndex: 1 },
    { mode: GameMode.PRO_ELEC_TEST_B, topic: '電流測定と作業安全', scenario: '導線を切り離さずに挟んで電流を測る機器を選ぶ。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_ELEC_POWER, sections: [
    { mode: GameMode.PRO_ELEC_POWER_A, topic: '変圧と電力変換', scenario: '交流から直流への変換を担う。', answerIndex: 1 },
    { mode: GameMode.PRO_ELEC_POWER_B, topic: '回転機と力率', scenario: '交流回路の有効電力を皮相電力で割った。', answerIndex: 5 },
  ] },
  { mode: GameMode.PRO_ELEC_FIRE, sections: [
    { mode: GameMode.PRO_ELEC_FIRE_A, topic: '自動火災報知設備', scenario: '火災を発見した人が手動で信号を送った。', answerIndex: 2 },
    { mode: GameMode.PRO_ELEC_FIRE_B, topic: '避難と消火設備', scenario: '停電時も避難口の位置を光で表示する。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_ELEC_HAZ, sections: [
    { mode: GameMode.PRO_ELEC_HAZ_A, topic: '燃焼と着火源', scenario: '火源を近づけたとき蒸気に引火する最低温度を求めた。', answerIndex: 0 },
    { mode: GameMode.PRO_ELEC_HAZ_B, topic: '静電気対策と危険情報', scenario: '化学品の取扱い上の注意や応急措置を文書で確認した。', answerIndex: 4 },
  ] },
  { mode: GameMode.PRO_ELEC_HVAC, sections: [
    { mode: GameMode.PRO_ELEC_HVAC_A, topic: '圧縮・凝縮・膨張', scenario: '高圧の冷媒蒸気が外部に熱を放出し液体になった。', answerIndex: 1 },
    { mode: GameMode.PRO_ELEC_HVAC_B, topic: '蒸発と温度差', scenario: '冷媒が周囲から熱を奪い気化した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_ELEC_BOILER, sections: [
    { mode: GameMode.PRO_ELEC_BOILER_A, topic: '計器と安全装置', scenario: '圧力が過大になったとき自動で蒸気を逃がす。', answerIndex: 1 },
    { mode: GameMode.PRO_ELEC_BOILER_B, topic: '熱回収とドレン', scenario: '排ガスの熱を利用してボイラー給水を温める。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_ELEC_DRAW, sections: [
    { mode: GameMode.PRO_ELEC_DRAW_A, topic: '図面の読解', scenario: '各電線の接続先を一本ずつ図に描き起こした。', answerIndex: 1 },
    { mode: GameMode.PRO_ELEC_DRAW_B, topic: '配線工事の材料', scenario: '電線の経路に沿って管状の保護材を選定した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_ELEC_LAW, sections: [
    { mode: GameMode.PRO_ELEC_LAW_A, topic: '資格と用品の法律', scenario: '工事に従事するために必要な免状の種類を調べたい。', answerIndex: 0 },
    { mode: GameMode.PRO_ELEC_LAW_B, topic: '低圧配電方式', scenario: '住宅で中性線を利用して100Vと200Vを使い分けている。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_BUILD_ARCH, sections: [
    { mode: GameMode.PRO_BUILD_ARCH_A, topic: '平面と立面', scenario: '各室の間取りと出入口を上から確認したい。', answerIndex: 0 },
    { mode: GameMode.PRO_BUILD_ARCH_B, topic: '断面と敷地', scenario: '吹抜けの内部を垂直に切って床と天井の高さを確認したい。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_BUILD_SITE, sections: [
    { mode: GameMode.PRO_BUILD_SITE_A, topic: '工程と工期', scenario: '余裕時間がなく、一日遅れると完成も一日遅れる作業経路を探す。', answerIndex: 1 },
    { mode: GameMode.PRO_BUILD_SITE_B, topic: '寸法と工事費', scenario: '設計図から資材数量を拾い単価を掛けて合計した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_BUILD_SURVEY, sections: [
    { mode: GameMode.PRO_BUILD_SURVEY_A, topic: '高さと位置', scenario: '標尺とレベルを使って二地点の高低差を調べた。', answerIndex: 0 },
    { mode: GameMode.PRO_BUILD_SURVEY_B, topic: '地形図の読取り', scenario: '地形図上で同じ高さの点をたどった線を選ぶ。', answerIndex: 2, calculations: true },
  ] },
  { mode: GameMode.PRO_BUILD_ESTATE, sections: [
    { mode: GameMode.PRO_BUILD_ESTATE_A, topic: '取引と担保', scenario: '住宅を使い続けながら銀行の債権の担保とした。', answerIndex: 1 },
    { mode: GameMode.PRO_BUILD_ESTATE_B, topic: '鑑定評価の方式', scenario: '将来の純賃料収入を現在価値に換算して価格を求めた。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_CRAFT_MACH, sections: [
    { mode: GameMode.PRO_CRAFT_MACH_A, topic: '切削加工', scenario: '丸棒自体を回転させ外径を削った。', answerIndex: 0 },
    { mode: GameMode.PRO_CRAFT_MACH_B, topic: '仕上げとねじ', scenario: '下穴の内側にねじ山を作る。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_CRAFT_WELD, sections: [
    { mode: GameMode.PRO_CRAFT_WELD_A, topic: '溶接部の構成', scenario: '溶接後の表面に連続する盛り上がりができた。', answerIndex: 1 },
    { mode: GameMode.PRO_CRAFT_WELD_B, topic: '探傷方法', scenario: '反射して戻る音波を測り内部欠陥を調べる。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_CRAFT_AUTO, sections: [
    { mode: GameMode.PRO_CRAFT_AUTO_A, topic: '発電と動力伝達', scenario: 'カーブで左右の車輪が異なる距離を進めるようにする。', answerIndex: 1 },
    { mode: GameMode.PRO_CRAFT_AUTO_B, topic: '制動と冷却', scenario: '急制動中の車輪ロックを抑える。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_CRAFT_SAFETY, sections: [
    { mode: GameMode.PRO_CRAFT_SAFETY_A, topic: '事故予防', scenario: '荷が落ちそうになったが負傷も損害も生じなかった。', answerIndex: 0 },
    { mode: GameMode.PRO_CRAFT_SAFETY_B, topic: '有害因子の管理', scenario: '作業地点のすぐそばにフードを設けて蒸気を吸い込む。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_CRAFT_QC, sections: [
    { mode: GameMode.PRO_CRAFT_QC_A, topic: '工程監視と重点管理', scenario: '不良の種類を件数順に並べ累積割合から対策の優先順位を決める。', answerIndex: 1 },
    { mode: GameMode.PRO_CRAFT_QC_B, topic: '原因分析と相関', scenario: '気温と売上の関係を一日一つの点で表す。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_MOVE_DRIVE, sections: [
    { mode: GameMode.PRO_MOVE_DRIVE_A, topic: '出庫管理と記録', scenario: '乗務前に運転者の体調と酒気帯びの有無を確認した。', answerIndex: 0 },
    { mode: GameMode.PRO_MOVE_DRIVE_B, topic: '輸送効率と配車', scenario: '空車走行削減の効果を、貨物を積んだ距離の比率で評価した。', answerIndex: 2, calculations: true },
  ] },
  { mode: GameMode.PRO_MOVE_TRADE, sections: [
    { mode: GameMode.PRO_MOVE_TRADE_A, topic: '商業書類と運送', scenario: '売主が買主宛てに単価や総額を記載した書類を送った。', answerIndex: 0 },
    { mode: GameMode.PRO_MOVE_TRADE_B, topic: '保税と原産地', scenario: '関税上の取扱いのため産品の生産国を証明する書面を求めた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_MOVE_TRAVEL, sections: [
    { mode: GameMode.PRO_MOVE_TRAVEL_A, topic: '企画旅行の区分', scenario: '学校から要望を聞いて旅行会社が修学旅行を企画した。', answerIndex: 1 },
    { mode: GameMode.PRO_MOVE_TRAVEL_B, topic: '手配と旅程管理', scenario: '旅行先で予定した宿泊サービスを受けられるよう調整した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_MOVE_SHIP, sections: [
    { mode: GameMode.PRO_MOVE_SHIP_A, topic: '船体の方向と寸法', scenario: '積荷で船が沈み、水面から船底までの長さが増した。', answerIndex: 1 },
    { mode: GameMode.PRO_MOVE_SHIP_B, topic: '速力と航海情報', scenario: '一時間で十海里進む船の速力を10と表す単位を選ぶ。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_LAW_CIVIL, sections: [
    { mode: GameMode.PRO_LAW_CIVIL_A, topic: '訴訟当事者', scenario: '民事の損害賠償請求で訴えられた側を選ぶ。', answerIndex: 1 },
    { mode: GameMode.PRO_LAW_CIVIL_B, topic: '不服申立てと終了', scenario: '地方裁判所の第一審判決に不服で高等裁判所へ申立てをした。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_LAW_REG, sections: [
    { mode: GameMode.PRO_LAW_REG_A, topic: '物件と所有権', scenario: '登記事項証明書で土地の地積を調べたい。', answerIndex: 0 },
    { mode: GameMode.PRO_LAW_REG_B, topic: '担保権と原因', scenario: '設定されている抵当権を登記記録で確認したい。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_LAW_ADMIN, sections: [
    { mode: GameMode.PRO_LAW_ADMIN_A, topic: '申請と行政指導', scenario: '新たな営業許可を求めて行政庁に書類を提出した。', answerIndex: 0 },
    { mode: GameMode.PRO_LAW_ADMIN_B, topic: '審査と不利益処分', scenario: '許可取消しに先立ち当事者に口頭で意見を述べる場を設けた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_LAW_WORK, sections: [
    { mode: GameMode.PRO_LAW_WORK_A, topic: '保険の適用', scenario: '業務中の事故による負傷の補償を検討する。', answerIndex: 0 },
    { mode: GameMode.PRO_LAW_WORK_B, topic: '労働条件と協定', scenario: '法定時間を超える残業について労使が書面で協定を結ぶ。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_LAW_IP, sections: [
    { mode: GameMode.PRO_LAW_IP_A, topic: '発明とデザイン', scenario: '製品の外観デザインについて意匠登録を受けた。', answerIndex: 1 },
    { mode: GameMode.PRO_LAW_IP_B, topic: '標識と著作物', scenario: '自作の小説を書いた時点で登録なしに発生する。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_FIN_BOOK, sections: [
    { mode: GameMode.PRO_FIN_BOOK_A, topic: '決算書の区別', scenario: '決算日時点の資産と負債の残高を知りたい。', answerIndex: 0 },
    { mode: GameMode.PRO_FIN_BOOK_B, topic: '取引の記帳', scenario: '現金勘定だけを取り出し増減を確認したい。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_FIN_TAX, sections: [
    { mode: GameMode.PRO_FIN_TAX_A, topic: '課税の基礎と所得', scenario: '基礎控除などを所得金額から差し引く。', answerIndex: 1 },
    { mode: GameMode.PRO_FIN_TAX_B, topic: '税額調整と徴収', scenario: '会社が給与の支払時に所得税などを天引きして納付した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_FIN_AUDIT, sections: [
    { mode: GameMode.PRO_FIN_AUDIT_A, topic: '現物と外部証拠', scenario: '監査人が取引先に売掛金残高を照会し直接返事を得た。', answerIndex: 1 },
    { mode: GameMode.PRO_FIN_AUDIT_B, topic: '計算と分析', scenario: '請求書の数量と単価を掛け直して金額を確認した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_FIN_FP, sections: [
    { mode: GameMode.PRO_FIN_FP_A, topic: '利息計算', scenario: '前期の利息も次期の利息の計算対象に含めた。', answerIndex: 1 },
    { mode: GameMode.PRO_FIN_FP_B, topic: 'リスクと換金性', scenario: '価格に大きな影響を与えずすぐ売却できる度合いを評価した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_FIN_BIZ, sections: [
    { mode: GameMode.PRO_FIN_BIZ_A, topic: '費用の分類', scenario: '生産を一時休止しても毎月同額を払う工場家賃を分類する。', answerIndex: 0 },
    { mode: GameMode.PRO_FIN_BIZ_B, topic: '損益分岐点分析', scenario: '売上から変動費だけを控除し固定費の回収に充てられる額を求めた。', answerIndex: 2, calculations: true },
  ] },
  { mode: GameMode.PRO_INFO_IT, sections: [
    { mode: GameMode.PRO_INFO_IT_A, topic: '経営と顧客管理', scenario: '部門別の会計や生産のデータを全社で一元管理したい。', answerIndex: 0 },
    { mode: GameMode.PRO_INFO_IT_B, topic: '供給網とサービス', scenario: 'サービス提供者と利用者が目標稼働率を取り決めた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_INFO_FE, sections: [
    { mode: GameMode.PRO_INFO_FE_A, topic: 'データ構造', scenario: '操作履歴を新しい順に取り消したい。', answerIndex: 0 },
    { mode: GameMode.PRO_INFO_FE_B, topic: '探索アルゴリズム', scenario: '昇順に並んだ一覧で中央の値と比較し候補を半分にした。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_INFO_SG, sections: [
    { mode: GameMode.PRO_INFO_SG_A, topic: '情報の保護', scenario: '許可のない書き換えによって記録の正確さが損なわれた。', answerIndex: 1 },
    { mode: GameMode.PRO_INFO_SG_B, topic: '可用性と認証', scenario: 'パスワードと本人の指紋を組み合わせてログインする。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_INFO_NET, sections: [
    { mode: GameMode.PRO_INFO_NET_A, topic: '経路と名前解決', scenario: 'ホスト名に対応するIPアドレスを問い合わせた。', answerIndex: 1 },
    { mode: GameMode.PRO_INFO_NET_B, topic: '設定配布と光回線', scenario: 'ネットワーク接続時にIPアドレスを自動で貸し出した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_INFO_PM, sections: [
    { mode: GameMode.PRO_INFO_PM_A, topic: 'プロジェクト管理', scenario: '見積りの前に作業を小さな単位に階層分解した。', answerIndex: 0 },
    { mode: GameMode.PRO_INFO_PM_B, topic: 'サービス管理', scenario: '原因の究明よりも停止中のサービス復旧を優先した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_EDU_CHILD, sections: [
    { mode: GameMode.PRO_EDU_CHILD_A, topic: '愛着と模倣', scenario: '大人が手をたたくのを見て同じ動作をした。', answerIndex: 1 },
    { mode: GameMode.PRO_EDU_CHILD_B, topic: '遊びと注意', scenario: '隣で別々に積み木を積み互いに干渉しなかった。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_EDU_TEACH, sections: [
    { mode: GameMode.PRO_EDU_TEACH_A, topic: '指導前と指導中', scenario: '授業途中の小テストで理解を確認し次の説明を変えた。', answerIndex: 1 },
    { mode: GameMode.PRO_EDU_TEACH_B, topic: '到達度と評価規準', scenario: '観点ごとに達成水準の具体例を表で示した。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_EDU_CAREER, sections: [
    { mode: GameMode.PRO_EDU_CAREER_A, topic: '面接の基本', scenario: '「どんな職場で働きたいですか」と尋ねた。', answerIndex: 1 },
    { mode: GameMode.PRO_EDU_CAREER_B, topic: '連携と就職支援', scenario: '相談者の同意を得て適切な専門機関へつないだ。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_EDU_PSY, sections: [
    { mode: GameMode.PRO_EDU_PSY_A, topic: '見立てと関係形成', scenario: '相談者が安心して悩みを話せる信頼関係ができた。', answerIndex: 1 },
    { mode: GameMode.PRO_EDU_PSY_B, topic: '本人支援と専門性', scenario: '経験豊かな専門家に自身の担当事例を相談し指導を受けた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_SERVICE_HAIR, sections: [
    { mode: GameMode.PRO_SERVICE_HAIR_A, topic: '毛髪の区分', scenario: '作業の順序に合わせて頭髪を複数の区域に分けて固定した。', answerIndex: 0 },
    { mode: GameMode.PRO_SERVICE_HAIR_B, topic: '毛量と安全確認', scenario: '長さを大きく変えずに毛量を減らした。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_SERVICE_CLEAN, sections: [
    { mode: GameMode.PRO_SERVICE_CLEAN_A, topic: '洗浄方式', scenario: '水を使わず有機溶剤で洗った。', answerIndex: 0 },
    { mode: GameMode.PRO_SERVICE_CLEAN_B, topic: '部分処理と仕上げ', scenario: '襟の一部分に付いたインク汚れだけを処理した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_SERVICE_RETAIL, sections: [
    { mode: GameMode.PRO_SERVICE_RETAIL_A, topic: '商品と在庫', scenario: '期末に店内の商品を数え帳簿残高と照合した。', answerIndex: 0 },
    { mode: GameMode.PRO_SERVICE_RETAIL_B, topic: '収益と購買指標', scenario: '一日の売上をその日の購入客数で割った。', answerIndex: 3, calculations: true },
  ] },
  { mode: GameMode.PRO_SERVICE_HOTEL, sections: [
    { mode: GameMode.PRO_SERVICE_HOTEL_A, topic: '専門職の役割', scenario: '料理に合うワインを専門に提案した。', answerIndex: 1 },
    { mode: GameMode.PRO_SERVICE_HOTEL_B, topic: '料理の提供形式', scenario: 'セットを注文せず前菜と主菜を個別に選び注文した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_GREEN_FARM, sections: [
    { mode: GameMode.PRO_GREEN_FARM_A, topic: '作付けと肥料', scenario: '同じ区画で毎年作物の種類を順に変えた。', answerIndex: 0 },
    { mode: GameMode.PRO_GREEN_FARM_B, topic: '生育環境の調整', scenario: '地表をわらで覆い水分の蒸発を抑えた。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_GREEN_FOREST, sections: [
    { mode: GameMode.PRO_GREEN_FOREST_A, topic: '森林の育成', scenario: '混みすぎた林から一部の木を伐り残った木の成長を促した。', answerIndex: 0 },
    { mode: GameMode.PRO_GREEN_FOREST_B, topic: '移植と土壌', scenario: '移植に備えて根の一部を切り細根の発生を促した。', answerIndex: 2 },
  ] },
  { mode: GameMode.PRO_GREEN_FISH, sections: [
    { mode: GameMode.PRO_GREEN_FISH_A, topic: '水域の環境', scenario: '養殖池で魚が呼吸に利用できる水中の酸素を測った。', answerIndex: 0 },
    { mode: GameMode.PRO_GREEN_FISH_B, topic: '資源と漁獲', scenario: '狙っていた魚種と別の魚も網に入った。', answerIndex: 3 },
  ] },
  { mode: GameMode.PRO_GREEN_ECO, sections: [
    { mode: GameMode.PRO_GREEN_ECO_A, topic: '有機汚濁の指標', scenario: '酸化剤を使い酸素相当量を求めた。', answerIndex: 1 },
    { mode: GameMode.PRO_GREEN_ECO_B, topic: '浮遊物と酸性度', scenario: '排水が酸性かアルカリ性かを調べた。', answerIndex: 3 },
  ] },
];
