import type {FluidAction} from './placedFluids';

export const BUCKET_ITEMS=['bucket','water_bucket','lava_bucket'] as const;
export type HotbarBucket=typeof BUCKET_ITEMS[number];
export function isHotbarBucket(item:unknown):item is HotbarBucket {
 return typeof item==='string'&&(BUCKET_ITEMS as readonly string[]).includes(item);
}

const waterAndLava=['water','lava'] as const;
const creativeEmptyBucket=['scoop','water','lava'] as const;
const individual={bucket:['scoop'],water_bucket:['water'],lava_bucket:['lava']} as const;
const none=[] as const;
export function bucketHotbarActions(item:unknown,infinite:boolean):readonly FluidAction['command'][] {
 return isHotbarBucket(item)?infinite?(item==='bucket'?creativeEmptyBucket:waterAndLava):individual[item]:none;
}

export function primaryBucketAction(item:HotbarBucket,infinite:boolean):FluidAction['command'] {
 return infinite?(item==='lava_bucket'?'lava':'water'):individual[item][0];
}
