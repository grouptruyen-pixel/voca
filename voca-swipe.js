/* Narrow touch gesture for adjacent TOEIC cards; does not intercept scrolling. */
(() => {
  "use strict";
  const excluded = 'a,button,input,select,textarea,label,summary,details,audio,video,[role="button"],[role="slider"],[contenteditable]:not([contenteditable="false"]),[data-no-swipe]';
  function register(app,current,next) {
    let gesture=null, blocked=false;
    const contacts=new Set();
    const selected=()=>Boolean(window.getSelection?.()?.isCollapsed===false);
    function down(event) {
      if(event.pointerType!=="touch")return;
      contacts.add(event.pointerId);
      if(contacts.size!==1||!event.isPrimary){blocked=true;gesture=null;return;}
      const route=current(), target=event.target;
      const region=target instanceof Element?target.closest('[data-voca-swipe]'):null;
      if(blocked||!route||!region||!app.contains(region)||target.closest(excluded)||selected())return;
      // Browser back gesture and pinch accessibility keep their edge.
      if(event.clientX<18||event.clientX>document.documentElement.clientWidth-18)return;
      gesture={pointer:event.pointerId,x:event.clientX,y:event.clientY,route,region,started:performance.now(),horizontal:false};
    }
    function move(event) {
      if(event.pointerId!==gesture?.pointer)return;
      if(contacts.size!==1||blocked||selected()){gesture=null;return;}
      const dx=Math.abs(event.clientX-gesture.x),dy=Math.abs(event.clientY-gesture.y);
      if(!gesture.horizontal && dy>17 && dy>dx*.80){gesture=null;return;}
      if(dx>=26&&dx>=dy*1.25)gesture.horizontal=true;
    }
    function finish(event) {
      if(event.pointerType!=="touch")return;
      contacts.delete(event.pointerId);
      if(contacts.size===0)blocked=false;
      if(event.pointerId!==gesture?.pointer)return;
      const saved=gesture;gesture=null;
      if(event.type!=="pointerup"||contacts.size||!saved.region.isConnected||current()!==saved.route||selected())return;
      const elapsed=performance.now()-saved.started;
      const dx=event.clientX-saved.x,dy=Math.abs(event.clientY-saved.y);
      const minimum=Math.min(90,Math.max(54,document.documentElement.clientWidth*.145));
      if(elapsed>740 || Math.abs(dx)<minimum || Math.abs(dx)<dy*1.4)return;
      setTimeout(()=>{if(current()===saved.route)next(saved.route,dx<0?1:-1);},0);
    }
    document.addEventListener('pointerdown',down,{capture:true,passive:true});
    document.addEventListener('pointermove',move,{capture:true,passive:true});
    document.addEventListener('touchmove',event=>{
      // Cancel only a confirmed one-finger horizontal gesture. This keeps the
      // browser from treating the next tap as an interruption of a scroll.
      if(gesture?.horizontal&&!blocked&&contacts.size===1&&event.touches.length===1&&event.cancelable)event.preventDefault();
    },{capture:true,passive:false});
    document.addEventListener('pointerup',finish,true);
    document.addEventListener('pointercancel',finish,{capture:true,passive:true});
    function clear(){
      gesture=null;blocked=false;contacts.clear();
    }
    window.addEventListener('pagehide',clear);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
  }
  window.VocaSwipe={register};
})();

