export const MAIL_TEMPLATE_IDS=['greeting','thanks','islandNews'] as const;
export type MailTemplate=typeof MAIL_TEMPLATE_IDS[number];
export const MAIL_LIMIT_PER_RESIDENT=14;
export interface ResidentMailRecord {template:MailTemplate;sentDay:number;read:boolean}
export const isMailTemplate=(id:unknown):id is MailTemplate=>MAIL_TEMPLATE_IDS.some(template=>template===id);
