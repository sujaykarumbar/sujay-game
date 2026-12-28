'use strict';

// A moving thumb is usually the primary pointer. A second touch can press a
// button without ever generating a click. Keep keyboard/AT activation too.
function onGamePress(button,action){
  button.onpointerdown=e=>{
    if(e.button!==0)return;
    e.preventDefault();
    action()
  };
  button.onclick=e=>{if(e.detail===0)action()}
}

function installDrivingInput($){
  const wheel=$('steeringWheel'),rim=$('wheelRim');
  const left=$('bikeLeft'),right=$('bikeRight');
  const gas=$('accelerate'),brake=$('reverse'),stunt=$('stunt');
  const held=new Map();
  const limit=125*Math.PI/180;
  let kind='',grab=null,angle=0,displayed=0;

  // Each pedal or arrow owns its own contact until the browser releases it.
  for(const button of [left,right,gas,brake,stunt]){
    button.onpointerdown=e=>{
      if(!kind||e.button!==0||held.has(button))return;
      e.preventDefault();
      button.setPointerCapture(e.pointerId);
      held.set(button,e.pointerId);
      button.classList.add('held')
    };
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
      if(held.get(button)!==e.pointerId)return;
      held.delete(button);
      button.classList.remove('held')
    }
  }
  function turn(value){
    if(value===displayed)return;
    displayed=value;
    rim.style.transform='rotate('+value+'rad)'
  }
  function center(){
    grab=null;
    angle=0;
    wheel.classList.remove('held');
    turn(0)
  }
  wheel.onpointerdown=e=>{
    if(!kind||kind==='bike'||grab||e.button!==0)return;
    e.preventDefault();
    wheel.setPointerCapture(e.pointerId);
    const b=wheel.getBoundingClientRect(),radius=b.width/2;
    const cx=b.left+radius,cy=b.top+b.height/2;
    const x=e.clientX-cx,y=e.clientY-cy;
    grab={id:e.pointerId,cx,cy,radius,startX:e.clientX,
      hub:Math.hypot(x,y)<radius*.44,last:Math.atan2(y,x)};
    wheel.classList.add('held')
  };
  wheel.onpointermove=e=>{
    if(!grab||e.pointerId!==grab.id)return;
    const x=e.clientX-grab.cx,y=e.clientY-grab.cy;
    if(grab.hub){
      // Horizontal drags on the hub are easier with a short thumb reach.
      angle=(e.clientX-grab.startX)*limit/grab.radius
    }else if(Math.hypot(x,y)<grab.radius*.24){
      // Crossing the centre must not suddenly flip the wheel by 180 degrees.
      grab.last=null
    }else{
      const next=Math.atan2(y,x);
      if(grab.last!==null){
        const diff=next-grab.last;
        angle+=Math.atan2(Math.sin(diff),Math.cos(diff))
      }
      grab.last=next
    }
    angle=Math.max(-limit,Math.min(limit,angle));
    turn(angle)
  };
  wheel.onpointerup=wheel.onpointercancel=wheel.onlostpointercapture=e=>{
    if(grab?.id===e.pointerId)center()
  };
  function clear(){
    for(const button of held.keys())button.classList.remove('held');
    held.clear();
    center()
  }
  function mode(next){
    if(kind===next)return;
    clear();
    kind=next;
    if(kind)document.body.dataset.driveControls=kind;
    else delete document.body.dataset.driveControls;
    brake.setAttribute('aria-label',kind==='course'?'Hold to brake':'Hold to brake or reverse')
  }
  function read(keys){
    const goLeft=keys.has('a')||keys.has('arrowleft')||held.has(left);
    const goRight=keys.has('d')||keys.has('arrowright')||held.has(right);
    const steer=grab?angle/limit:Number(goRight)-Number(goLeft);
    if(kind!=='bike')turn(steer*limit);
    const stop=keys.has('s')||keys.has('arrowdown')||held.has(brake);
    const go=keys.has('w')||keys.has('arrowup')||held.has(gas);
    // Unlike walking, full steering must not reduce the available throttle.
    return [steer,stop?-1:go?1:0,keys.has('shift')||held.has(stunt)]
  }
  return {mode,read,clear}
}
