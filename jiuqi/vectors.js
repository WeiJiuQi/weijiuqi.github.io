// A deterministic point field. Repaint only when layout or theme changes.
(() => {
  const canvas = document.getElementById("vectors");
  const ctx = canvas.getContext("2d");
  const portrait = document.querySelector(".portrait");
  if (!ctx) return;
  function draw() {
    let seed = 347;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const {sin,cos} = Math;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const {width:w,height:h,top,left} = canvas.getBoundingClientRect();
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.scale(ratio,ratio);
    const rect = portrait.getBoundingClientRect();
    const cx = rect.left + rect.width/2 - left;
    const cy = rect.top + rect.height/2 - top;
    const unit = rect.width/292;
    const mobile = getComputedStyle(portrait).gridRowEnd !== "3";
    const edge = document.querySelector(".identity").getBoundingClientRect().right - left;
    const dark = document.documentElement.dataset.theme==="dark";
    ctx.translate(cx,cy);
    ctx.scale(unit,unit);
    ctx.fillStyle = ctx.strokeStyle = dark ? "#73afff" : "#2565dc";
    const point = (x,y,r,o) => {
      if (o <= .005) return;
      ctx.globalAlpha = Math.min(o,1);
      ctx.beginPath();
      ctx.arc(x,y,r,0,2*Math.PI);
      ctx.fill();
    };
    const fade = (x,y) => {
      const safe = mobile ? Math.min((x+230)/125,(241-y)/89) :
        Math.max((x*unit+cx-edge+2)/87,(y*unit+cy-h+74)/69);
      const tail = Math.max(0, Math.min(1,(x+655)/290));
      return Math.max(0,Math.min(1,safe)) * tail * (mobile ? .72 : 1);
    };
    // Two projected grids fan out behind the portrait.
    for(let layer=0;layer<2;layer++) {
      const step = layer?8.3:7.5;
      for(let row=-21;row<=21;row++) {
        const t = row/21;
        for(let col=-95;col<144;col++) {
          const u = col*step;
          const x = u + 21*t + 31*sin(u/145+t*1.4+layer);
          const v = u/160 + .61*t;
          const y = layer ?
            80 + 65*cos(v+.65) - 69*sin(u/246-.15) + t*(63+31*sin(u/107)) :
            46 - .28*u - 73*sin(v+.52) + t*(66+25*cos(u/126)) + 18*t*t;
          const a = (1-.58*Math.abs(t)) * (layer ? .44 : .72) * (.6+.4*cos(u/88+t*3));
          point(x,y,(layer?1:1.15)+.35*sin(v+t*3),a*fade(x,y));
        }
      }
    }
    // Scattered samples and local neighborhoods.
    const nodes = [];
    for(let i=0;i<240;i++) {
      const x = random()*910-376;
      const y = random()*487-248;
      if (Math.hypot(x,y)<137) continue;
      const opacity = fade(x,y)*(.14+random()*.58);
      if (i%3===0) nodes.push({x,y,opacity});
      else point(x,y,.55+random()*1.5,opacity*.6);
    }
    nodes.forEach(({x,y,opacity},i) => {
      for(let j=0;j<i;j++){
        const b=nodes[j];
        const length=Math.hypot(x-b.x,y-b.y);
        if(length>109 || !opacity || !b.opacity) continue;
        ctx.globalAlpha = Math.min(b.opacity,opacity)*.61*(1-length/134);
        ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(b.x,b.y);ctx.stroke();
      }
      point(x,y,1.2+2.65*random(),opacity);
    });
  }
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
  observer.observe(portrait);
  window.addEventListener("palette",draw);
  document.fonts.ready.then(draw);
})();
