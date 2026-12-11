import {MAX_PROJECTS,isScene, type Scene, type MusicProject} from './project';

const DB_NAME = 'learning-rogue-music-creator';
interface Assignment { scene: Scene; projectName: string; wav: Blob; }
export type AssignmentLabels = Partial<Record<Scene, string>>;
let database: Promise<IDBDatabase> | undefined;
function open() {
  if (!database) database = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('Storage unavailable')); return; }
    const request = indexedDB.open(DB_NAME, 2);
    request.onupgradeneeded = event => {
      if (event.oldVersion < 1) {
        request.result.createObjectStore('projects', {keyPath: 'id'});
        request.result.createObjectStore('scenes', {keyPath: 'scene'});
      }
      request.result.createObjectStore('draft');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  }).then(db => {
    db.onversionchange = () => { db.close(); database = undefined; };
    return db;
  }).catch(error => { database = undefined; throw error; });
  return database;
}
async function access<T>(table: 'projects' | 'scenes' | 'draft', write: boolean, query: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(table, write ? 'readwrite' : 'readonly');
    const request = query(tx.objectStore(table));
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
export const loadProjects = async () => ((await access('projects', false, store => store.getAll())) as MusicProject[])
  .sort((a, b) => b.updatedAt - a.updatedAt);
export const saveProject = (project: MusicProject) => access('projects', true, store => store.put(project));
export const deleteProject = (id: string) => access('projects', true, store => store.delete(id));
export const loadAssignmentLabels = async (): Promise<AssignmentLabels> => Object.fromEntries(
  ((await access('scenes', false, store => store.getAll())) as Assignment[]).map(({scene, projectName}) => [scene, projectName]),
);
export const setScene = (scene: Scene, projectName: string, wav: Blob) =>
  access('scenes', true, store => store.put({scene, projectName, wav} satisfies Assignment));
export const resetScene = (scene: Scene) => access('scenes', true, store => store.delete(scene));
export async function getSceneBgm(scene: string): Promise<Blob | undefined> {
  if (!isScene(scene)) return;
  try {
    const record = await access('scenes', false, store => store.get(scene)) as Assignment | undefined;
    return record?.wav instanceof Blob ? record.wav : undefined;
  } catch { return undefined; } // unavailable storage must never silence stock BGM
}

export const loadDraft = async () => await access('draft', false, store => store.get('active')) as MusicProject | undefined;
export const saveDraft = (project: MusicProject) => access('draft', true, store => store.put(project, 'active'));
export const deleteDraft = () => access('draft', true, store => store.delete('active'));

/** Clear audio takes, rendered BGM, saved songs, and unsaved drafts together. */
export async function clearMusicLibrary(): Promise<void> {
  if (typeof indexedDB === 'undefined') return;
  const db = await open();
  await new Promise<void>((resolve, reject) => {
    const tables = ['projects', 'scenes', 'draft'];
    const tx = db.transaction(tables, 'readwrite');
    for (const table of tables) tx.objectStore(table).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

/** Save the untouched source snapshot and replace the active draft atomically. */
export async function startArrangementDraft(source:MusicProject|undefined,arranged:MusicProject):Promise<'created'|'full'> {
 const db=await open();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(['projects','draft'],'readwrite');
  const projects=tx.objectStore('projects'), drafts=tx.objectStore('draft');
  const count=projects.count(), existing=source?projects.getKey(source.id):undefined;
  let outcome:'created'|'full'='full',ready=false;
  const finish=()=>{
   if(ready||count.readyState!=='done'||(existing&&existing.readyState!=='done'))return;
   ready=true;
   // Reserve room to save the new arrangement. A full library never loses a song or draft.
   const originalIsNew=source&&existing?.result===undefined;
   if(count.result+(originalIsNew?1:0)>=MAX_PROJECTS)return;
   if(source)projects.put(source);
   drafts.put(arranged,'active');
   outcome='created';
  };
  count.onsuccess=finish;if(existing)existing.onsuccess=finish;
  tx.oncomplete=()=>resolve(outcome);
  tx.onabort=()=>reject(tx.error??new Error('Could not start an arrangement'));
  tx.onerror=()=>reject(tx.error??new Error('Could not start an arrangement'));
 });
}
