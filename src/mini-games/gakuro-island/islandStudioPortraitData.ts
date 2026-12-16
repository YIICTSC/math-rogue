export const STUDIO_PORTRAIT_LIMIT=512*1024;
export function isStudioPortraitData(value:unknown):value is string {
 return typeof value==='string'&&value.length<=Math.ceil(STUDIO_PORTRAIT_LIMIT/3)*4+25&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/=]+$/.test(value);
}
