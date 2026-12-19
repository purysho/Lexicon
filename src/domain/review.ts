import type { Rating, Review } from './types';
const DAY=86400000;
/** Transparent heuristic (not research-validated): Again due now/0d, Hard +1d/int1, Good new +2d else double cap 30 (min2). Uses UTC elapsed 24h periods. */
export function schedule(review:Review|undefined, deckId:string, entryId:string, rating:Rating, now:Date):Review{
  const prior=review?.intervalDays??0; let interval:number;
  if(rating==='again') interval=0; else if(rating==='hard') interval=1; else interval = prior===0?2:Math.min(30,Math.max(2,prior*2));
  return { deckId, entryId, dueAt:new Date(now.getTime()+interval*DAY).toISOString(), intervalDays:interval, lastRating:rating, updatedAt:now.toISOString() };
}
export function isDue(r:Review, now:Date):boolean{ return new Date(r.dueAt).getTime()<=now.getTime(); }
export function dueEntryIds(reviews:Review[], deckId:string, newEntryIds:string[], now:Date):Set<string>{
  const s=new Set<string>(newEntryIds);
  for(const r of reviews) if(r.deckId===deckId && isDue(r,now)) s.add(r.entryId);
  return s;
}
