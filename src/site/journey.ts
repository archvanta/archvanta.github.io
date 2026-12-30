/** Parametric study, unrelated to any private building. No continuous loop or scroll interception. */
export function mountJourney(root: HTMLElement) {
  const canvas = root.querySelector('canvas');
  const ctx = canvas?.getContext('2d');
  const stage = root.querySelector<HTMLElement>('.av-stage');
  if (!canvas || !ctx || !stage) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  let frame = 0;
  let last = '';
  function draw() {
    frame = 0;
    if (!canvas || !ctx || !stage) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    const mobile = w < 800;
    const rtl = document.documentElement.dir === 'rtl';
    const position = clamp(-root.getBoundingClientRect().top / Math.max(1, root.offsetHeight - h));
    const progress = still.matches ? 0.27 : position;
    const key = [w,h,rtl,Math.round(progress * 600),still.matches].join(':');
    if (key === last) return;
    last = key;
    const dpr = Math.min(devicePixelRatio || 1, mobile ? 1.4 : 1.75, 2200 / w);
    if (canvas.width !== Math.round(w*dpr)) canvas.width = Math.round(w*dpr);
    if (canvas.height !== Math.round(h*dpr)) canvas.height = Math.round(h*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const t = clamp(progress * 2.25);
    const solid = clamp((t - 0.06) * 1.45);
    const fade = clamp((progress - .38) * 5);
    root.style.setProperty('--av-corridor', String(still.matches ? 0 : fade));
    root.style.setProperty('--av-depth', String(1 + clamp((progress - .53) * 2) * .16));
    root.style.setProperty('--av-intro', String(still.matches ? 1 : 1 - clamp(position * 6) * .95));
    const cx = mobile ? w/2 : w*(rtl ? .30 : .70);
    const cy = mobile ? h*.246 : h*.48;
    const size = Math.min(mobile ? w*.87 : w*.52, h*(mobile ? .59 : 1.03));
    // Deterministic stars; the much fainter second plane moves more slowly.
    for (let i=1;i<Math.min(640, w*.5);i++) {
      const x = ((i*137.328 + 37*Math.sin(i*71)) % w);
      const y = ((i*i*3.73 + t*(i%5)*4) % h);
      ctx.fillStyle = 'rgba(198,227,255,' + (.15 + (i%9)*.073) + ')';
      ctx.beginPath();ctx.arc(x,y,i%13 === 0 ? 1.12 : .57,0,Math.PI*2);ctx.fill();
    }
    ctx.save();
    ctx.translate(cx,cy);
    ctx.scale(size/900,size/900);
    const glow = ctx.createRadialGradient(30,25,0,0,0,490);
    glow.addColorStop(0,'rgba(76,144,225,.46)');
    glow.addColorStop(.66,'rgba(48,96,158,.13)');
    glow.addColorStop(1,'rgba(26,61,111,0)');
    ctx.fillStyle=glow;ctx.fillRect(-500,-500,1000,1000);
    for (let i=0;i<3;i++) {
      ctx.beginPath();ctx.ellipse(0,10,475+i*76,172+i*100,-.32+t*.12,0,Math.PI*2);
      ctx.strokeStyle='rgba(157,201,245,.26)';ctx.lineWidth=1;ctx.stroke();
    }
    type Point = [number, number];
    const angle=.52 + t*.55;
    const tilt=.37 - t*.15;
    const project = (x:number,y:number,z:number):Point => {
      const depth = x*Math.sin(angle) + y*Math.cos(angle);
      const zoom = 1240/(1420-depth) * (1 + t*.14);
      return [(x*Math.cos(angle)-y*Math.sin(angle))*zoom,(depth*tilt-z)*zoom];
    };
    const poly = (pts:Point[],fill:string,stroke:string,line=1.15) => {
      ctx.beginPath();
      pts.forEach(([x,y],i)=>i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
      ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=line;ctx.strokeStyle=stroke;ctx.stroke();
    };
    const ice = 'rgba(172,214,255,' + (.62-solid*.46) + ')';
    const dark = 'rgba(6,17,32,' + (.44 + solid*.55) + ')';
    const amber = 'rgba(255,180,103,'+(.55+solid*.45)+')';
    // The viewing angle stays in one quadrant. Draw the two visible facades, then the roof.
    function box(x:number,y:number,z:number,a:number,b:number,height:number,slab:boolean) {
      const level = (k:number) => [project(x-a,y-b,k),project(x+a,y-b,k),project(x+a,y+b,k),project(x-a,y+b,k)] as const;
      const lo = level(z), hi = level(z+height);
      const side = (n:number) => 'rgba('+n+','+(n+13)+','+(n+26)+','+(.21+solid*.79)+')';
      poly([lo[1],lo[2],hi[2],hi[1]],slab?side(84):dark,ice);
      poly([lo[2],lo[3],hi[3],hi[2]],slab?side(158):dark,ice);
      if (!slab) {
        for (let i=0;i<=32;i++) {
          const px=x-a+2*a*i/32, py=y-b+2*b*i/32;
          const lit = i%11===4 || i%13===2;
          const c = lit && solid>.35 ? amber : ice;
          poly([project(px,y+b,z),project(px,y+b,z+height)],'transparent',c,1.45);
          poly([project(x+a,py,z),project(x+a,py,z+height)],'transparent',ice);
        }
      }
      poly([...hi],slab?side(185):dark,ice);
      if(slab) poly([lo[2],lo[3]],'transparent',amber,1.75);
    }
    for(let i=0;i<5;i++) {
      const z=(i-2)*(66+(1-solid)*20)-25;
      const x=Math.sin(i*1.45)*48;
      const a=286-i*16,b=176-i*8;
      box(x,0,z,a,b,11,true);
      if (i<4) box(x,0,z+11,a-49,b-27,54,false);
      else {
        for(let j=-8;j<=8;j++) poly([project(x+j*23,-b,z+12),project(x+j*23,b,z+12)],'transparent','rgba(19,47,71,.43)',1);
        box(x,0,z+12,85,54,20,false);
      }
    }
    ctx.restore();
  }
  function queue() { if (!frame) frame = requestAnimationFrame(draw); }
  draw();
  root.classList.add('av-mounted');
  window.addEventListener('scroll',queue,{passive:true});
  window.addEventListener('resize',queue);
  still.addEventListener('change',queue);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('scroll',queue);
    window.removeEventListener('resize',queue);
    still.removeEventListener('change',queue);
    root.classList.remove('av-mounted');
  };
}
