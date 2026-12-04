import {useEffect, useRef} from 'react';
import type {BufferGeometry,Material,Object3D} from 'three';
import {assetUrl} from '../../utils/assetPaths';
import './islandLearningBoardVisual.css';

export type IslandLearningBoardVisualProps={lowQuality:boolean;lang:0|1|2};
const modelPath='models/gakuro-island/school/island-school-notice-board.glb';
const modelBytes=18664;

/** Optional illustration only: the surrounding board content owns interaction and accessibility. */
export function IslandLearningBoardVisual({lowQuality}:IslandLearningBoardVisualProps) {
  const host=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if(lowQuality||!host.current)return;
    const element=host.current;
    const controller=new AbortController();
    const {signal}=controller;
    let release:()=>void=()=>{};
    const fallback=()=>{
      controller.abort();
      release();
      element.dataset.islandLearningBoardVisual='css';
    };
    const timer=window.setTimeout(fallback,4000);

    async function start(){
      try{
        const [T,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
        if(signal.aborted)return;
        const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'low-power'});
        const scene=new T.Scene();
        let closed=false,model:Object3D|undefined;
        const canvas=renderer.domElement;
        const disposeModel=(root:Object3D)=>{
          const geometries=new Set<BufferGeometry>(),materials=new Set<Material>();
          root.traverse(part=>{
            if(part instanceof T.Mesh){
              geometries.add(part.geometry);
              for(const material of ([] as Material[]).concat(part.material)) materials.add(material);
            }
          });
          for(const geometry of geometries)geometry.dispose();
          for(const material of materials)material.dispose();
        };
        release=()=>{
          if(closed)return;
          closed=true;
          canvas.removeEventListener('webglcontextlost',fallback);
          canvas.remove();
          if(model)disposeModel(model);
          scene.clear();
          renderer.dispose();
          renderer.forceContextLoss();
        };
        canvas.addEventListener('webglcontextlost',fallback);
        renderer.setSize(288,119,false);
        renderer.outputColorSpace=T.SRGBColorSpace;

        // Use the app's base path, but never route this decorative asset to an external origin.
        const url=new URL(assetUrl(modelPath),window.location.href);
        if(url.origin!==window.location.origin)throw new Error('Board artwork must be local');
        const response=await fetch(url,{signal,mode:'same-origin',redirect:'error'});
        if(!response.ok)throw new Error('Board artwork unavailable');
        const bytes=await response.arrayBuffer();
        if(bytes.byteLength!==modelBytes)throw new Error('Unexpected board artwork');
        if(signal.aborted)return;
        const binary=new DataView(bytes);
        // This exact model is self-contained; prevent accidental external GLTF resource requests.
        const jsonLength=binary.getUint32(12,true);
        if(binary.getUint32(0,true)!==0x46546c67||binary.getUint32(16,true)!==0x4e4f534a||jsonLength===0||jsonLength>bytes.byteLength-20)throw new Error('Invalid GLB');
        const gltfJson=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,jsonLength)));
        if(gltfJson.images?.length||!Array.isArray(gltfJson.buffers)||gltfJson.buffers.length!==1||'uri' in gltfJson.buffers[0])throw new Error('External GLB resource');
        const parsed=await new GLTFLoader().parseAsync(bytes,'');
        if(signal.aborted){disposeModel(parsed.scene);return;}
        model=parsed.scene;
        scene.add(model);
        const camera=new T.OrthographicCamera(-.89,.89,.368,-.368,.1,10);
        camera.position.set(.46,.62,2.2);
        camera.lookAt(0,.30,.02);
        scene.add(new T.HemisphereLight('#fff4dc','#b2c3b6',2.3));
        const light=new T.DirectionalLight('#fff1cf',1.65);
        light.position.set(-1,2,3);
        scene.add(light);
        renderer.render(scene,camera);
        if(renderer.getContext().isContextLost())throw new Error('Board context lost');
        element.append(canvas);
        element.dataset.islandLearningBoardVisual='webgl';
        window.clearTimeout(timer);
      }catch{
        window.clearTimeout(timer);
        if(!signal.aborted)fallback();
      }
    }
    void start();
    return ()=>{
      window.clearTimeout(timer);
      fallback();
    };
  },[lowQuality]);
  return <div ref={host} className="gi-learning-board-visual" data-island-learning-board-visual="css" aria-hidden="true">
    <span className="gi-learning-board-visual-fallback"><i/><i/><i/></span>
  </div>;
}
