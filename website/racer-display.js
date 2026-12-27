// Used only in the iframe for browsers with no WebGL context.
// Expose the small renderer interface used by the original standalone build.
(()=>{
 THREE.WebGLRenderer=class {
   constructor(){
     const cpu=softwareRenderer(),draw=cpu.render;
     cpu.capabilities={getMaxAnisotropy:()=>1};
     cpu.render=(scene,camera)=>{
       if(!scene.userData.sky){
         const u=scene.children.find(o=>o.material?.uniforms?.hor)?.material.uniforms;
         if(u)scene.userData.sky={topColor:u.top,horizonColor:u.hor}
       }
       cpu.adjustDetail(true,performance.now()/1000);
       draw(scene,camera)
     };
     return cpu
   }
 }
})();
