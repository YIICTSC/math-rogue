/** Local, fictional island coins. The bank never uses profile points or money. */
export const MAX_ISLAND_BANK_COINS=999_999;
export const ISLAND_BANK_RECEIPTS=8;
export const ISLAND_BANK_HOURS={open:8,close:20} as const;
export type BankAction='deposit'|'withdraw';
export interface BankReceipt{action:BankAction;amount:number;day:number;minute:number;balance:number}
export interface IslandBankLedger{version:1;balance:number;revision:number;receipts:BankReceipt[]}
const record=(x:unknown):x is Record<string,unknown>=>typeof x==='object'&&x!==null&&!Array.isArray(x);
const integer=(x:unknown,min:number,max:number):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min&&x<=max;
export function parseIslandBank(value:unknown):IslandBankLedger|undefined{
 if(!record(value)||value.version!==1||!integer(value.balance,0,MAX_ISLAND_BANK_COINS)||
    !integer(value.revision,1,Number.MAX_SAFE_INTEGER)||!Array.isArray(value.receipts)||
    value.receipts.length!==Math.min(value.revision,ISLAND_BANK_RECEIPTS))return;
 const receipts:BankReceipt[]=[];
 for(const r of value.receipts){
  if(!record(r)||(r.action!=='deposit'&&r.action!=='withdraw')||!integer(r.amount,1,MAX_ISLAND_BANK_COINS)||
     !integer(r.day,1,100_000)||!integer(r.minute,480,1199)||!integer(r.balance,0,MAX_ISLAND_BANK_COINS))return;
  const previous=r.balance+(r.action==='deposit'?-r.amount:r.amount);
  const prior=receipts.at(-1);
  if(!integer(previous,0,MAX_ISLAND_BANK_COINS)||(prior&&(previous!==prior.balance||r.day*1440+r.minute<prior.day*1440+prior.minute))||
     (!prior&&value.revision<=ISLAND_BANK_RECEIPTS&&previous!==0))return;
  receipts.push({action:r.action,amount:r.amount,day:r.day,minute:r.minute,balance:r.balance});
 }
 if(value.balance!==receipts.at(-1)?.balance)return;
 return {version:1,balance:value.balance,revision:value.revision,receipts};
}
export function sameIslandBank(a?:IslandBankLedger,b?:IslandBankLedger){
 return a===b||Boolean(a&&b&&a.balance===b.balance&&a.revision===b.revision&&a.receipts.length===b.receipts.length&&
  a.receipts.every((r,i)=>{const s=b.receipts[i];return r.action===s.action&&r.amount===s.amount&&r.day===s.day&&r.minute===s.minute&&r.balance===s.balance;}));
}
