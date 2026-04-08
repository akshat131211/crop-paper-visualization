/* ═══════════════════════════════════════════════════════════════
   GA-ANN & PhaT — Full Programmatic Visualization Engine v2
   Enhanced pipeline animation + architecture diagrams
   ═══════════════════════════════════════════════════════════════ */

// ─── Shared Utility ───
function roundRect(ctx, x, y, w, h, r){
  ctx.beginPath();
  ctx.moveTo(x+r, y);
  ctx.lineTo(x+w-r, y);
  ctx.quadraticCurveTo(x+w, y, x+w, y+r);
  ctx.lineTo(x+w, y+h-r);
  ctx.quadraticCurveTo(x+w, y+h, x+w-r, y+h);
  ctx.lineTo(x+r, y+h);
  ctx.quadraticCurveTo(x, y+h, x, y+h-r);
  ctx.lineTo(x, y+r);
  ctx.quadraticCurveTo(x, y, x+r, y);
  ctx.closePath();
}
function lerp(a,b,t){return a+(b-a)*t;}
function easeInOut(t){return t<0.5?2*t*t:1-Math.pow(-2*t+2,2)/2;}

// ─── ENHANCED PIPELINE CANVAS ───
(function(){
const canvas = document.getElementById('pipeline-canvas');
if(!canvas) return;
const ctx = canvas.getContext('2d');
let W, H, dpr, frame=0, activeStep=0, autoPlay=true, speed=1;
const particles=[];
const dataTrails=[];
const miniCharts={};

function resize(){
  dpr = window.devicePixelRatio||1;
  const r = canvas.getBoundingClientRect();
  W = r.width; H = r.height;
  canvas.width = W*dpr; canvas.height = H*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
resize(); window.addEventListener('resize', resize);

const colors = {
  temporal: '#38bdf8', attention: '#a78bfa', static: '#fb923c',
  output: '#34d399', pos: '#f472b6'
};

// ─── PIPELINE NODES DEFINITION ───
const pipelineNodes = [
  {id:'sat', label:'SICKLE Dataset', desc:'Multi-Sensor Input', icon:'🛰️', color:colors.temporal, x: 0.1, y: 0.5},
  {id:'pre', label:'Pre-Process', desc:'Clean + Plot Split', icon:'✂️', color:colors.output, x: 0.28, y: 0.3},
  {id:'feat', label:'Feature Extraction', desc:'Temporal Phenology + Static', icon:'🌿', color:colors.attention, x: 0.28, y: 0.7},
  {id:'scale', label:'Normalize', desc:'StandardScaler', icon:'📊', color:colors.pos, x: 0.46, y: 0.5},
  {id:'gaann', label:'GA-ANN', desc:'Pop=16 · Gen=10', icon:'🧬', color:colors.temporal, x: 0.72, y: 0.25},
  {id:'phat', label:'PhaT', desc:'Transformer · 5 layers', icon:'⚡', color:colors.output, x: 0.72, y: 0.75},
  {id:'eval', label:'Evaluate', desc:'6 Metrics · No Leak', icon:'✅', color:colors.pos, x: 0.9, y: 0.5}
];

const edges = [
  {from: 0, to: 1}, // sat -> pre
  {from: 0, to: 2}, // sat -> feat
  {from: 1, to: 3}, // pre -> scale
  {from: 2, to: 3}, // feat -> scale
  {from: 3, to: 4}, // scale -> gaann
  {from: 3, to: 5}, // scale -> phat
  {from: 4, to: 6}, // gaann -> eval
  {from: 5, to: 6}  // phat -> eval
];

const dataParticles = [];

// ─── Data Particle class ───
class DataParticle {
  constructor(from, to, color, size){
    this.fx=from.ax; this.fy=from.ay;
    this.tx=to.ax; this.ty=to.ay;
    this.t=0; this.color=color; this.size=size||3;
    this.speed = (0.0035 + Math.random()*0.006) * speed;
    this.trail=[];
    this.offset = (Math.random()-0.5)*20;
    this.info = ["(B,22)", "0x"+Math.floor(Math.random()*4096).toString(16), "0."+Math.floor(Math.random()*999)][Math.floor(Math.random()*3)];
  }
  update(){
    this.t += this.speed;
    if(this.t>1) this.t=1;
    const et = easeInOut(this.t);
    this.x = lerp(this.fx, this.tx, et);
    this.y = lerp(this.fy, this.ty, et) + Math.sin(this.t*Math.PI*3)*this.offset;
    this.trail.push({x:this.x, y:this.y, a:1});
    if(this.trail.length>22) this.trail.shift();
    this.trail.forEach(p=>p.a*=0.86);
  }
  draw(ctx){
    // Trail
    this.trail.forEach(p=>{
      ctx.beginPath();
      ctx.arc(p.x, p.y, this.size*0.5, 0, Math.PI*2);
      ctx.fillStyle = this.color + Math.floor(p.a*120).toString(16).padStart(2,'0');
      ctx.fill();
    });
    // Main dot
    ctx.save();
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI*2);
    ctx.fillStyle = this.color;
    ctx.fill();
    
    // Floating tech text
    if(this.t > 0.1 && this.t < 0.9){
      ctx.fillStyle = this.color + 'aa';
      ctx.font = '5px "JetBrains Mono", Consolas, monospace';
      ctx.fillText(this.info, this.x + 6, this.y - 4);
    }
    ctx.restore();
  }
  get done(){ return this.t >= 1; }
}

// ─── Animations for active blocks ───
function drawOrbitingSatellites(x, y, frame) {
    const sats = [
        {name: 'S2', color: '#60a5fa', dist: 45, spd: 0.02, angle:0},
        {name: 'S1', color: '#818cf8', dist: 38, spd: 0.025, angle:2.1},
        {name: 'L8', color: '#c084fc', dist: 50, spd: 0.015, angle:4.2}
    ];
    sats.forEach(s => {
        const ax = x + Math.cos(frame*s.spd + s.angle) * s.dist;
        const ay = y + Math.sin(frame*s.spd + s.angle) * (s.dist*0.6);
        ctx.beginPath(); ctx.arc(ax, ay, 10, 0, Math.PI*2);
        ctx.fillStyle = 'rgba(10,14,26,0.9)'; ctx.fill();
        ctx.lineWidth=1; ctx.strokeStyle = s.color; ctx.stroke();
        ctx.fillStyle = s.color; ctx.font = 'bold 7px Inter'; ctx.textAlign='center';
        ctx.fillText(s.name, ax, ay+2.5);
        // connector to center
        ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(x,y);
        ctx.strokeStyle = s.color+'22'; ctx.stroke();
    });
}

function drawProcessingViz(x, y, type, frame){
  ctx.save();
  if(type === 'waveform'){
    ctx.beginPath();
    ctx.strokeStyle = '#38bdf888';
    ctx.lineWidth = 1;
    for(let i=0;i<40;i++){
      const px = x - 20 + i;
      const py = y + Math.sin(i*0.4 + frame*0.08)*6 + Math.cos(i*0.1 - frame*0.04)*4;
      if(i===0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    for(let i=0;i<10;i++){
        ctx.fillStyle = `rgba(56,189,248,${0.1 + Math.random()*0.2})`;
        ctx.fillRect(x - 20 + i*4, y + 10, 2, Math.abs(Math.sin(frame*0.1 + i))*8);
    }
  }
  if(type === 'matrix'){
    for(let r=0;r<4;r++){
      for(let c=0;c<5;c++){
        const val = Math.abs(Math.sin(frame*0.04+r*c*0.7+r*1.2));
        ctx.fillStyle = `rgba(167,139,250,${val*0.6})`;
        ctx.fillRect(x - 15 + c*7, y - 10 + r*7, 5, 5);
        if (val > 0.8) {
            ctx.fillStyle = '#fff';
            ctx.font = '3px monospace';
            ctx.fillText((Math.random()>0.5?'1':'0'), x - 14 + c*7, y - 6 + r*7);
        }
      }
    }
  }
  if(type === 'bars'){
    for(let i=0;i<6;i++){
      const h = 5 + Math.abs(Math.sin(frame*0.05+i*0.8))*14;
      ctx.fillStyle = `rgba(52,211,153,${0.3+i*0.1})`;
      ctx.fillRect(x - 18 + i*7, y + 15 - h, 5, h);
    }
    ctx.beginPath();
    ctx.strokeStyle = '#34d39999';
    for(let i=0;i<6;i++){
        const px = x - 15.5 + i*7;
        const py = y + 15 - (5 + Math.abs(Math.sin(frame*0.05+i*0.8))*14) - 4;
        if(i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// ─── Pipeline Frame ───
function drawPipeline(){
  ctx.clearRect(0,0,W,H);
  
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVE PIPELINE ARCHITECTURE', 20, 25);
  
  // Update node absolute positions
  pipelineNodes.forEach(n => {
      n.ax = n.x * W;
      n.ay = n.y * H;
  });

  // Background Grid Matrix Logic (Complex aesthetic)
  ctx.strokeStyle = 'rgba(148,163,184,0.03)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for(let i=0; i<W; i+=40){ ctx.moveTo(i, 0); ctx.lineTo(i, H); }
  for(let i=0; i<H; i+=40){ ctx.moveTo(0, i); ctx.lineTo(W, i); }
  ctx.stroke();
  
  // Edges
  edges.forEach(edge => {
    const fromNode = pipelineNodes[edge.from];
    const toNode = pipelineNodes[edge.to];
    
    // Pulse highlight logic if active
    let isActiveEdge = false;
    if (activeStep === 0 && edge.from === 0) isActiveEdge = true;
    if (activeStep === 1 && edge.from === 1) isActiveEdge = true;
    if (activeStep === 2 && edge.from === 2) isActiveEdge = true;
    if (activeStep === 3 && edge.from === 3) isActiveEdge = true;
    if (activeStep === 4 && edge.from === 4) isActiveEdge = true;
    if (activeStep === 5 && edge.from === 5) isActiveEdge = true;
    
    ctx.beginPath();
    ctx.moveTo(fromNode.ax, fromNode.ay);
    ctx.bezierCurveTo(fromNode.ax + (toNode.ax-fromNode.ax)/2, fromNode.ay, 
                      fromNode.ax + (toNode.ax-fromNode.ax)/2, toNode.ay, 
                      toNode.ax, toNode.ay);
    
    ctx.strokeStyle = isActiveEdge ? fromNode.color : 'rgba(148,163,184,0.15)';
    ctx.lineWidth = isActiveEdge ? 2 : 1;
    if(isActiveEdge){
      ctx.setLineDash([8, 8]);
      ctx.lineDashOffset = -frame * 0.5 * Math.max(0.5, speed);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Draw Arrowhead
    const t = 0.55;
    const nx = lerp(fromNode.ax, toNode.ax, t);
    const ny = lerp(fromNode.ay, toNode.ay, t);
    ctx.save();
    ctx.translate(nx, ny);
    ctx.rotate(Math.atan2(toNode.ay-fromNode.ay, toNode.ax-fromNode.ax));
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(8, 0); ctx.lineTo(0, 4);
    ctx.fillStyle = isActiveEdge ? fromNode.color : 'rgba(148,163,184,0.3)';
    ctx.fill();
    ctx.restore();
    
    // Spawn particles occasionally
    if(isActiveEdge && Math.random()<0.08*speed) {
        dataParticles.push(new DataParticle(fromNode, toNode, fromNode.color, 3));
    }
  });

  for(let i=dataParticles.length-1; i>=0; i--){
    dataParticles[i].update();
    dataParticles[i].draw(ctx);
    if(dataParticles[i].done) dataParticles.splice(i,1);
  }
  
  // Draw Nodes
  pipelineNodes.forEach((node, i)=>{
    const nx = node.ax;
    const ny = node.ay;
    const isActive = (i === activeStep || (activeStep >= 4 && (i===4||i===5)));
    const isPast = (i <= activeStep);
    
    if(isActive){
      ctx.beginPath();
      ctx.arc(nx, ny, 32 + Math.sin(frame*0.06)*4, 0, Math.PI*2);
      ctx.fillStyle = node.color + '22';
      ctx.fill();
    }
    
    ctx.beginPath();
    ctx.arc(nx, ny, isActive? 28: 24, 0, Math.PI*2);
    ctx.fillStyle = '#0a0e1a';
    ctx.fill();
    ctx.strokeStyle = isPast ? node.color : '#334155';
    ctx.lineWidth = isActive ? 2.5 : 1.5;
    ctx.stroke();
    
    ctx.fillStyle = isPast ? '#f8fafc' : '#64748b';
    ctx.font = 'bold 11px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(node.label, nx, ny + 4);
    
    if (isPast) {
       ctx.fillStyle = node.color;
       ctx.font = '14px Arial';
       ctx.fillText(node.icon, nx, ny - 10);
    }
    
    ctx.fillStyle = '#64748b';
    ctx.font = '9px Inter';
    ctx.fillText(node.desc, nx, ny + 45);
    
    if(isActive){
      if(i===0) drawOrbitingSatellites(nx, ny, frame);
      if(i===1) drawProcessingViz(nx, ny+65, 'waveform', frame);
      if(i===2) drawProcessingViz(nx, ny+65, 'matrix', frame);
      if(i===3) drawProcessingViz(nx, ny-45, 'bars', frame);
      if(i===4 || i===5) drawProcessingViz(nx, ny+55, 'waveform', frame);
    }
    
    if(isActive){
      ctx.fillStyle = node.color + '15';
      ctx.strokeStyle = node.color + '88';
      ctx.lineWidth = 1;
      const py = ny + 28;
      roundRect(ctx, nx - 40, py - 6, 80, 14, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = node.color;
      ctx.font = 'bold 7px Inter';
      let msg = "Processing...";
      if(i===0) msg = "100+ Plots loaded";
      if(i===1) msg = "Remove -9999 Nodata";
      if(i===2) msg = "VPD / GDD / NDVI";
      if(i===3) msg = "(x - u) / s";
      if(i===4) msg = "Tournament k=3";
      if(i===5) msg = "Attention Weights";
      if(i===6) msg = "Distillation applied";
      ctx.fillText(msg, nx, py+1);
    }
  });

  frame++;
  requestAnimationFrame(drawPipeline);
}

// ─── Controls ───
const btnAuto = document.getElementById('btn-auto');
const btnStep = document.getElementById('btn-step');
const btnReset = document.getElementById('btn-reset');
const btnSpeed = document.getElementById('btn-speed');
const stepDots = document.querySelectorAll('.step-dot');
const stepConns = document.querySelectorAll('.step-connector');

function updateStepUI(){
  stepDots.forEach((d,i)=> d.classList.toggle('active', i<=activeStep));
  stepConns.forEach((c,i)=> c.classList.toggle('active', i<activeStep));
}

if(btnAuto) btnAuto.onclick=()=>{
  autoPlay=!autoPlay;
  btnAuto.textContent = autoPlay ? '⏸ Pause' : '▶ Auto Play';
  btnAuto.classList.toggle('active', autoPlay);
};
if(btnStep) btnStep.onclick=()=>{
  activeStep = (activeStep+1)%7;
  updateStepUI();
};
if(btnReset) btnReset.onclick=()=>{
  activeStep=0; dataParticles.length=0; updateStepUI();
};
if(btnSpeed) btnSpeed.onclick=()=>{
  speed = speed===1?2:speed===2?3:1;
  btnSpeed.textContent = speed+'× Speed';
};

setInterval(()=>{
  if(autoPlay){ activeStep=(activeStep+1)%7; updateStepUI(); }
}, 4000);

updateStepUI();
drawPipeline();
})();


// ─── GA-ANN ARCHITECTURE CANVAS ───
(function(){
const canvas = document.getElementById('gaann-arch-canvas');
if(!canvas) return;
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio||1;
const W = canvas.clientWidth, H = canvas.clientHeight;
canvas.width = W*dpr; canvas.height = H*dpr;
ctx.setTransform(dpr,0,0,dpr,0,0);

let frame = 0;
const colors = {
  input: '#38bdf8', hidden1: '#a78bfa', hidden2: '#34d399',
  hidden3: '#fb923c', output: '#f472b6', ga: '#f472b6'
};

const layers = [
  {name:'Input Layer\n(22 features)', neurons:8, x:0.07, color:colors.input},
  {name:'Hidden 1\n(256 neurons)', neurons:7, x:0.24, color:colors.hidden1},
  {name:'Hidden 2\n(128 neurons)', neurons:6, x:0.41, color:colors.hidden2},
  {name:'Hidden 3\n(64 neurons)', neurons:5, x:0.55, color:colors.hidden3},
  {name:'Output\n(6 classes)', neurons:6, x:0.70, color:colors.output}
];

function neuronY(li, ni){
  const l = layers[li];
  const totalH = H * 0.62;
  const gap = totalH / (l.neurons + 1);
  return H*0.18 + gap * (ni + 1);
}

function drawGA(){
  ctx.clearRect(0,0,W,H);
  
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GA-ANN Architecture — Genetic Algorithm Evolves MLP Population', W*0.4, 22);

  // Connections with animated signal
  for(let li=0; li<layers.length-1; li++){
    for(let ni=0; ni<layers[li].neurons; ni++){
      for(let nj=0; nj<layers[li+1].neurons; nj++){
        const x1 = layers[li].x * W + 12;
        const y1 = neuronY(li, ni);
        const x2 = layers[li+1].x * W - 12;
        const y2 = neuronY(li+1, nj);
        
        // Animated weight visualization
        const weight = Math.sin(frame*0.02 + ni*0.7 + nj*0.4 + li);
        const absW = Math.abs(weight);
        const alpha = 0.05 + absW * 0.2;
        
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = weight > 0 
          ? `rgba(52,211,153,${alpha})` 
          : `rgba(248,113,113,${alpha})`;
        ctx.lineWidth = 0.5 + absW;
        ctx.stroke();
      }
    }
  }
  
  // Neurons with activation
  layers.forEach((l, li)=>{
    for(let ni=0; ni<l.neurons; ni++){
      const x = l.x * W;
      const y = neuronY(li, ni);
      const activation = (Math.sin(frame*0.04 + ni*1.3 + li*2) + 1) / 2;
      
      ctx.save();
      ctx.shadowColor = l.color;
      ctx.shadowBlur = 4 + activation * 10;
      
      // Outer ring
      ctx.beginPath();
      ctx.arc(x, y, 11, 0, Math.PI*2);
      ctx.fillStyle = `rgba(15,22,42,0.9)`;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = l.color;
      ctx.stroke();
      
      // Inner activation indicator
      ctx.beginPath();
      ctx.arc(x, y, 6 * activation, 0, Math.PI*2);
      ctx.fillStyle = l.color + Math.floor(activation * 200 + 55).toString(16);
      ctx.fill();
      
      ctx.restore();
    }
    // Layer label
    ctx.fillStyle = l.color;
    ctx.font = 'bold 9px Inter, sans-serif';
    ctx.textAlign = 'center';
    l.name.split('\n').forEach((line, i)=>{
      ctx.fillText(line, l.x*W, H - 28 + i*11);
    });
  });
  
  // ─── GA Population Panel (right) ───
  const gaX = W * 0.88;
  const gaW = W * 0.22;
  
  ctx.fillStyle = 'rgba(244,114,182,0.04)';
  ctx.strokeStyle = colors.ga + '33';
  ctx.lineWidth = 1;
  roundRect(ctx, gaX-gaW/2, 35, gaW, H-65, 10);
  ctx.fill(); ctx.stroke();
  
  ctx.fillStyle = colors.ga;
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('GA Population', gaX, 28);
  ctx.font = '8px Inter, sans-serif';
  ctx.fillText('16 Individuals · 10 Generations', gaX, H-20);
  
  // Individual MLPs
  const popSize = 8;
  const currentGen = Math.floor(frame / 120) % 10;
  
  for(let i=0; i<popSize; i++){
    const y = 55 + i*(H-120)/popSize;
    const isElite = i < 3;
    const alive = Math.sin(frame*0.015 + i*0.8) > -0.5;
    
    // Mini MLP icon
    const miniW = 50;
    const mx = gaX - miniW/2;
    for(let c=0;c<4;c++){
      const cx1 = mx + c*(miniW/3);
      const dots = [3,2,2,2][c];
      for(let d=0;d<dots;d++){
        ctx.beginPath();
        ctx.arc(cx1, y + 5 + d*6 - 8, 2, 0, Math.PI*2);
        ctx.fillStyle = alive 
          ? (isElite ? '#34d399' : '#94a3b8') 
          : '#1e293b';
        ctx.fill();
      }
    }
    
    // Fitness bar
    const fitness = 0.25 + 0.45 * Math.abs(Math.sin(frame*0.008 + i*1.5)) + (isElite ? 0.15 : 0);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(gaX - 35, y + 16, 70, 4);
    ctx.fillStyle = isElite ? '#34d399' : '#64748b';
    ctx.fillRect(gaX - 35, y + 16, 70 * Math.min(fitness, 1), 4);
    
    // Rank badge
    ctx.fillStyle = isElite ? '#34d399' : '#475569';
    ctx.font = 'bold 7px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`#${i+1}`, gaX - 40, y + 8);
    ctx.textAlign = 'left';
    ctx.fillText(`${(fitness*100).toFixed(0)}%`, gaX + 38, y + 8);
  }
  
  // GA Operators flow
  ctx.fillStyle = colors.ga;
  ctx.font = 'bold 8px Inter, sans-serif';
  ctx.textAlign = 'center';
  const ops = ['Select','Cross','Mutate','Elite'];
  const opY = H - 55;
  ops.forEach((op, i)=>{
    const ox = gaX - gaW/2 + 15 + i*(gaW-30)/3;
    ctx.fillStyle = colors.ga + '22';
    ctx.strokeStyle = colors.ga + '44';
    roundRect(ctx, ox-14, opY-6, 28, 14, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = colors.ga;
    ctx.fillText(op, ox, opY+4);
    if(i<3){ctx.fillText('→', ox+20, opY+4);}
  });
  
  // Gen counter
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Generation ${currentGen}/10`, gaX, 50);

  // Connection from GA panel to network
  ctx.beginPath();
  ctx.setLineDash([4,4]);
  ctx.moveTo(gaX - gaW/2, H/2);
  ctx.lineTo(layers[4].x*W + 18, H/2);
  ctx.strokeStyle = colors.ga+'33';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = colors.ga+'66';
  ctx.font = '7px Inter, sans-serif';
  ctx.fillText('Evolve weights & structure', (gaX-gaW/2 + layers[4].x*W+18)/2, H/2-6);

  frame++;
  requestAnimationFrame(drawGA);
}
drawGA();
})();


// ─── PhaT ARCHITECTURE CANVAS ───
(function(){
const canvas = document.getElementById('phat-arch-canvas');
if(!canvas) return;
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio||1;
const W = canvas.clientWidth, H = canvas.clientHeight;
canvas.width = W*dpr; canvas.height = H*dpr;
ctx.setTransform(dpr,0,0,dpr,0,0);

let frame = 0;
const colors = {
  temporal: '#38bdf8', attention: '#a78bfa', static: '#fb923c',
  output: '#34d399', pos: '#f472b6'
};

function drawBlock(x, y, w, h, label, desc, color, isActive){
  ctx.save();
  if(isActive){
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
  }
  ctx.fillStyle = 'rgba(15,22,42,0.88)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x-w/2, y, w, h, 6);
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 10px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x, y + 15);
  ctx.fillStyle = color;
  ctx.font = '8px Inter, sans-serif';
  ctx.fillText(desc, x, y + 28);
  ctx.restore();
}

function drawArrow(x1, y1, x2, y2, color){
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color + '55';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2-4, y2-4);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2+4, y2-4);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawPhaT(){
  ctx.clearRect(0,0,W,H);
  
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 15px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PhaT — Dual-Branch Transformer Organization', W/2, 25);
  
  const bW = 140, bH = 34; // Wider center blocks
  const tempX = W * 0.28;  // Shift right slightly to give space for matrices
  const statX = W * 0.72;  // Shift left slightly to keep symmetry
  const activeBlock = Math.floor(frame / 90) % 5;
  
  // Organization Panel Backgrounds
  ctx.fillStyle = 'rgba(15,22,42,0.6)';
  ctx.strokeStyle = 'rgba(56,189,248,0.2)';
  roundRect(ctx, tempX - 240, 40, 430, 285, 12); // Pushed even wider left to hold external matrices
  ctx.fill(); ctx.stroke();
  
  ctx.fillStyle = 'rgba(15,22,42,0.6)';
  ctx.strokeStyle = 'rgba(251,146,60,0.2)';
  roundRect(ctx, statX - 120, 40, 240, 285, 12); 
  ctx.fill(); ctx.stroke();
  
  // ─── TEMPORAL BRANCH ───
  ctx.fillStyle = colors.temporal;
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TEMPORAL SEQUENCE BRANCH', tempX, 65);
  ctx.fillStyle = '#64748b';
  ctx.font = '9px Inter';
  ctx.fillText('Dynamic time-series parsing over 24 steps', tempX, 78);
  
  const tempBlocks = [
    {y:100, label:'Input Projection', color:colors.temporal, desc:'Conv1D / Linear  →  192-dim'},
    {y:145, label:'+ DOY Positional', color:colors.pos, desc:'Sin/Cos( DayOfYear / 365 )'},
    {y:190, label:'Transformer Encoder ×5', color:colors.attention, desc:'8 heads · Pointwise FFN · LayerNorm'},
    {y:235, label:'Temporal Pool', color:colors.temporal, desc:'Global Average Pooling'},
  ];
  
  tempBlocks.forEach((b, i)=>{
    drawBlock(tempX, b.y, bW, bH, b.label, b.desc, b.color, i===activeBlock);
    if(i < tempBlocks.length-1){
      drawArrow(tempX, b.y + bH, tempX, tempBlocks[i+1].y, b.color);
      // Dimensions
      ctx.fillStyle = '#64748b';
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      if (i===0 || i===1) ctx.fillText('(B, 24, 192)', tempX + 6, b.y + bH + 6);
      if (i===2) ctx.fillText('(B, 192)', tempX + 6, b.y + bH + 6);
    }
  });

  // ─── Q/K/V Splitting Matrix ───
  // Positioned well outside to the left of the main blocks
  const qkvX = tempX - bW/2 - 75; 
  const qkvY = 190;
  ctx.fillStyle = colors.attention;
  ctx.font = 'bold 8px Inter';
  ctx.textAlign = 'center';
  ctx.fillText('Split Q,K,V', qkvX - 15, qkvY - 14);
  
  const vAlpha = 0.5 + Math.sin(frame*0.08)*0.3;
  for(let j=0; j<3; j++) {
      ctx.fillStyle = `rgba(167,139,250,${j===0?vAlpha:j===1?Math.max(0,vAlpha-0.2):Math.max(0,vAlpha-0.4)})`;
      ctx.fillRect(qkvX - 25, qkvY - 8 + j*9, 20, 7);
      ctx.fillStyle = '#fff';
      ctx.font = '6px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(['Q','K','V'][j], qkvX - 15, qkvY - 2 + j*9);
  }
  // Arrow to Transformer body
  ctx.beginPath();
  ctx.moveTo(qkvX - 5, qkvY - 4);
  ctx.lineTo(qkvX + 10, qkvY - 4);
  ctx.lineTo(qkvX + 10, qkvY + 17);
  ctx.lineTo(tempX - bW/2, qkvY + 17);
  ctx.strokeStyle = colors.attention;
  ctx.stroke();

  // ─── Animated attention heatmap ───
  // Positioned completely outside to the left for maximum organization
  const hmX = tempX - 180, hmY = 240, hmSize = 65;
  ctx.fillStyle = 'rgba(167,139,250,0.05)';
  ctx.strokeStyle = colors.attention + '66';
  ctx.lineWidth = 1;
  roundRect(ctx, hmX - 10, hmY - 18, hmSize + 20, hmSize + 30, 6);
  ctx.fill(); ctx.stroke();
  
  ctx.fillStyle = colors.attention;
  ctx.font = 'bold 9px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Self-Attention', hmX + hmSize/2, hmY - 6);
  
  // 4 mini grids
  const headSize = hmSize / 2 - 2;
  const offsets = [[0,0], [1,0], [0,1], [1,1]];
  for(let h=0; h<4; h++) {
      const hx = hmX + offsets[h][0] * (headSize + 4);
      const hy = hmY + offsets[h][1] * (headSize + 4);
      const cells = 8;
      const cs = headSize / cells;
      
      for(let r=0;r<cells;r++){
        for(let c=0;c<cells;c++){
          let diag = 0;
          if (h===0) diag = 1 - Math.abs(r-c)/cells;
          if (h===1) diag = c > r ? 0.8 : 0.1;
          if (h===2) diag = (r+c)%3 === 0 ? 0.9 : 0.2;
          if (h===3) diag = Math.exp(-Math.pow(r-c,2)/10);
          
          const anim = Math.sin(frame*0.035 + r*0.5 + c*0.3 + h*2)*0.2;
          const val = Math.max(0, diag * 0.7 + anim);
          ctx.fillStyle = `rgba(167,139,250,${val})`;
          ctx.fillRect(hx + c*cs, hy + r*cs, cs-0.5, cs-0.5);
        }
      }
  }
  
  // Dotted connection to transformer
  ctx.beginPath();
  ctx.setLineDash([3,3]);
  ctx.moveTo(hmX + hmSize/2, hmY - 18);
  ctx.lineTo(hmX + hmSize/2, 224);
  ctx.lineTo(tempX - bW/2, 224);
  ctx.strokeStyle = colors.attention + '66';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.setLineDash([]);

  // ─── Positional Encoding Waveform ───
  // Positioned aligned to DOY Positional block to stay away from the arrow
  const peX = tempX + bW/2 + 50;
  const peY = 158;
  ctx.beginPath();
  ctx.strokeStyle = colors.pos + 'ee';
  ctx.lineWidth = 1.5;
  for(let i=0; i<30; i++){
      const py = peY + Math.sin(i*0.3 - frame*0.1)*8 * Math.cos(i*0.08);
      if(i===0) ctx.moveTo(peX-15+i, py); else ctx.lineTo(peX-15+i, py);
  }
  ctx.stroke();
  ctx.fillStyle = colors.pos;
  ctx.font = '7px Inter';
  ctx.textAlign = 'center';
  ctx.fillText('Sine Wave', peX, peY - 12);
  
  ctx.beginPath();
  ctx.moveTo(peX - 25, peY);
  ctx.lineTo(tempX + bW/2, peY);
  ctx.strokeStyle = colors.pos+'55';
  ctx.stroke();
  
  // ─── STATIC BRANCH ───
  ctx.fillStyle = colors.static;
  ctx.font = 'bold 11px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STATIC FEATURE BRANCH', statX, 65);
  ctx.fillStyle = '#64748b';
  ctx.font = '9px Inter';
  ctx.fillText('Tabular metadata, regional zones', statX, 78);
  
  const statBlocks = [
    {y:100, label:'Tabular Features', color:colors.static, desc:'YEAR, AREA_HA, SEASON'},
    {y:145, label:'Linear Embedding', color:colors.static, desc:'Dense(in, 192) + ReLU'},
    {y:190, label:'LayerNorm + Dropout', color:colors.static, desc:'Normalize (p=0.25)'},
    {y:235, label:'Static Representation', color:colors.static, desc:'Fixed vector representation'},
  ];
  
  statBlocks.forEach((b, i)=>{
    drawBlock(statX, b.y, bW, bH, b.label, b.desc, b.color, false);
    if(i < statBlocks.length-1){
      drawArrow(statX, b.y + bH, statX, statBlocks[i+1].y, b.color);
      // Dimensions
      ctx.fillStyle = '#64748b';
      ctx.font = '7px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      if (i===0) ctx.fillText('(B, 3)', statX + 6, b.y + bH + 6);
      if (i===1 || i===2) ctx.fillText('(B, 192)', statX + 6, b.y + bH + 6);
    }
  });
  
  // ─── FUSION & OUTPUT ───
  const fuseY = 345;
  ctx.save();
  ctx.shadowColor = colors.output;
  ctx.shadowBlur = 15;
  ctx.fillStyle = 'rgba(15,22,42,0.9)';
  ctx.strokeStyle = colors.output;
  ctx.lineWidth = 2;
  roundRect(ctx, W/2 - 110, fuseY, 220, 52, 10);
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  
  // Concat visualization inside fusion block
  ctx.fillStyle = colors.temporal;
  ctx.fillRect(W/2 - 70, fuseY + 10, 68, 5);
  ctx.fillStyle = colors.static;
  ctx.fillRect(W/2 + 2, fuseY + 10, 68, 5);
  
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 13px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Concat(384) → Linear(128) → Classify', W/2, fuseY + 30);
  ctx.fillStyle = colors.output;
  ctx.font = '10px Inter, sans-serif';
  ctx.fillText('Softmax + Focal Loss + KL Divergence', W/2, fuseY + 45);
  ctx.restore();
  
  // Big connection arrows to fusion
  drawArrow(tempX, 269, W/2 - 50, fuseY, colors.temporal);
  ctx.fillStyle = '#64748b'; ctx.font = '8px monospace'; ctx.textAlign='left';
  ctx.fillText('(B, 192)', tempX + 15, 308);
  
  drawArrow(statX, 269, W/2 + 50, fuseY, colors.static);
  ctx.textAlign='right';
  ctx.fillText('(B, 192)', statX - 15, 308);
  
  // Output + Distillation
  ctx.fillStyle = colors.output;
  ctx.font = 'bold 12px Inter, sans-serif';
  ctx.textAlign='center';
  ctx.fillText('→ 6-Class Crop Probabilities', W/2, fuseY + 70);
  
  const distY = fuseY + 80;
  ctx.fillStyle = 'rgba(244,114,182,0.08)';
  ctx.strokeStyle = '#f472b6' + '66';
  ctx.lineWidth = 1;
  roundRect(ctx, W/2 - 170, distY, 340, 32, 6);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f472b6';
  ctx.font = '10px Inter, sans-serif';
  ctx.fillText('🎓 Teacher Ensemble: XGBoost + LightGBM + CatBoost  | α=0.35  |  T=2.0', W/2, distY + 13);
  ctx.font = '9px "JetBrains Mono", monospace';
  ctx.fillText('L = (1-α)*FocalLoss(Student, True) + α*KLD(Student, Teacher)', W/2, distY + 25);

  frame++;
  requestAnimationFrame(drawPhaT);
}
drawPhaT();
})();


// ─── GA EVOLUTION CANVAS ───
(function(){
const canvas = document.getElementById('ga-evolution-canvas');
if(!canvas) return;
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio||1;
const W = canvas.clientWidth, H = canvas.clientHeight;
canvas.width = W*dpr; canvas.height = H*dpr;
ctx.setTransform(dpr,0,0,dpr,0,0);

let frame = 0;
const popSize=16, gens=10, elites=5;
const fitData = [];
for(let g=0;g<gens;g++){
  const gen=[];
  for(let i=0;i<popSize;i++){
    gen.push(0.25 + g*0.045 + (i<elites?0.08:0) + Math.random()*0.12 - 0.03);
  }
  gen.sort((a,b)=>b-a);
  fitData.push(gen);
}

function drawEvolution(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#f8fafc'; ctx.font='bold 13px Inter, sans-serif'; ctx.textAlign='center';
  ctx.fillText('GA Evolution — Population Fitness Over 10 Generations', W/2, 22);
  
  const currentGen = Math.floor((frame/120)%gens);
  const padL=60,padR=30,padT=45,padB=50;
  const plotW=W-padL-padR, plotH=H-padT-padB;
  
  // Grid
  ctx.strokeStyle='#334155'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(padL,padT); ctx.lineTo(padL,padT+plotH); ctx.lineTo(padL+plotW,padT+plotH); ctx.stroke();
  
  ctx.fillStyle='#94a3b8'; ctx.font='9px Inter, sans-serif'; ctx.textAlign='right';
  for(let i=0;i<=5;i++){
    const y=padT+plotH-(i/5)*plotH;
    ctx.fillText((i/5*0.7).toFixed(2), padL-8, y+3);
    ctx.beginPath(); ctx.moveTo(padL,y); ctx.lineTo(padL+plotW,y); ctx.strokeStyle='#1e293b'; ctx.stroke();
  }
  
  ctx.textAlign='center';
  for(let g=0;g<gens;g++){
    const x=padL+(g+0.5)/gens*plotW;
    ctx.fillStyle=g===currentGen?'#34d399':'#94a3b8';
    ctx.font=g===currentGen?'bold 10px Inter':'9px Inter'; ctx.fillText('G'+g, x, padT+plotH+18);
  }
  
  for(let g=0;g<=currentGen;g++){
    const genData=fitData[g], barGroupW=plotW/gens, barW=Math.max(2,(barGroupW-4)/popSize);
    for(let i=0;i<popSize;i++){
      const x=padL+g*barGroupW+2+i*barW, barH=(genData[i]/0.7)*plotH;
      let alpha=g<currentGen?0.7:((frame%120)/120);
      ctx.fillStyle=i<elites?`rgba(52,211,153,${alpha})`:`rgba(148,163,184,${alpha*0.4})`;
      ctx.fillRect(x, padT+plotH-barH, barW-0.5, barH);
    }
  }
  
  // Best fitness line
  ctx.beginPath(); ctx.strokeStyle='#34d399'; ctx.lineWidth=2;
  for(let g=0;g<=currentGen;g++){
    const x=padL+(g+0.5)/gens*plotW, y=padT+plotH-(fitData[g][0]/0.7)*plotH;
    g===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
  }
  ctx.stroke();
  
  ctx.fillStyle='#34d399'; ctx.font='bold 10px Inter'; ctx.textAlign='left';
  ctx.fillText(`Gen ${currentGen} — Best: ${fitData[currentGen][0].toFixed(4)}`, padL+5, padT-5);
  
  frame++;
  requestAnimationFrame(drawEvolution);
}
drawEvolution();
})();


// ─── TRAINING FLOW CANVAS ───
(function(){
const canvas = document.getElementById('training-flow-canvas');
if(!canvas) return;
const ctx = canvas.getContext('2d');
const dpr = window.devicePixelRatio||1;
const W = canvas.clientWidth, H = canvas.clientHeight;
canvas.width = W*dpr; canvas.height = H*dpr;
ctx.setTransform(dpr,0,0,dpr,0,0);

let frame = 0;
const steps = [
  {icon:'📥',label:'Load SICKLE',desc:'S2+S1+L8 .npz',color:'#38bdf8'},
  {icon:'✂️',label:'Group Split',desc:'No leak PLOT_ID',color:'#f472b6'},
  {icon:'🧪',label:'Feature Eng.',desc:'NDVI, GDD, VPD',color:'#a78bfa'},
  {icon:'📊',label:'Scale',desc:'Fit on train',color:'#94a3b8'},
  {icon:'🧬',label:'GA-ANN',desc:'16 MLPs × 10 gen',color:'#34d399'},
  {icon:'⚡',label:'PhaT',desc:'5-layer TF',color:'#fb923c'},
  {icon:'🎓',label:'Distill',desc:'XGB/LGBM/CB',color:'#f472b6'},
  {icon:'✅',label:'Evaluate',desc:'6 metrics',color:'#34d399'},
];

function drawFlow(){
  ctx.clearRect(0,0,W,H);
  ctx.fillStyle='#f8fafc'; ctx.font='bold 13px Inter, sans-serif'; ctx.textAlign='center';
  ctx.fillText('Complete Training Pipeline — Data Ingestion to Evaluation', W/2, 22);
  
  const activeIdx = Math.floor(frame/90) % steps.length;
  const pad=15, stepW=(W-pad*2)/steps.length;
  
  steps.forEach((s,i)=>{
    const x=pad+i*stepW+stepW/2, y=H/2;
    const isActive=i===activeIdx, isPast=i<activeIdx;
    ctx.save();
    if(isActive){ctx.shadowColor=s.color;ctx.shadowBlur=12;}
    ctx.fillStyle=isActive?'rgba(15,22,42,0.95)':'rgba(15,22,42,0.6)';
    ctx.strokeStyle=isActive?s.color:(isPast?s.color+'66':'#334155');
    ctx.lineWidth=isActive?2:1;
    roundRect(ctx, x-stepW/2+3, y-32, stepW-6, 64, 8);
    ctx.fill(); ctx.stroke(); ctx.shadowBlur=0;
    ctx.font='16px sans-serif'; ctx.textAlign='center'; ctx.fillText(s.icon, x, y-8);
    ctx.fillStyle=isActive?'#f8fafc':'#94a3b8';
    ctx.font=`${isActive?'bold ':''}9px Inter`;
    ctx.fillText(s.label, x, y+12);
    ctx.fillStyle=isActive?s.color:'#64748b';
    ctx.font='7px Inter'; ctx.fillText(s.desc, x, y+24);
    ctx.restore();
    if(i<steps.length-1){
      const ax=x+stepW/2-2;
      ctx.beginPath(); ctx.moveTo(ax-3,y); ctx.lineTo(ax+3,y);
      ctx.strokeStyle=isPast?s.color+'66':'#334155'; ctx.lineWidth=1.5; ctx.stroke();
    }
  });
  
  ctx.fillStyle='#f472b6'; ctx.font='bold 9px Inter'; ctx.textAlign='center';
  ctx.fillText('×5 Seeds (42, 52, 62, 72, 82) → Full pipeline repeated for each seed', W/2, H-10);
  
  frame++;
  requestAnimationFrame(drawFlow);
}
drawFlow();
})();


// ─── ABLATION BARS ───
(function(){
const container = document.getElementById('ablation-bars');
if(!container) return;
const data = [
  {label:'Full Pipeline', value:20.25, color:'green'},
  {label:'− Distillation', value:17.80, color:'blue'},
  {label:'− Phenology Features', value:15.20, color:'violet'},
  {label:'− GA (random MLP)', value:14.50, color:'amber'},
  {label:'− All Enhancements', value:12.00, color:'pink'}
];
const max = 25;
data.forEach(d=>{
  const row = document.createElement('div');
  row.className = 'ablation-row';
  row.innerHTML = `
    <div class="ablation-label">${d.label}</div>
    <div class="ablation-track">
      <div class="ablation-fill ${d.color}" style="width:0%">${d.value.toFixed(1)}%</div>
    </div>`;
  container.appendChild(row);
  setTimeout(()=>{
    row.querySelector('.ablation-fill').style.width = (d.value/max*100)+'%';
  }, 400);
});
})();


// ─── Intersection Observer ───
const observer = new IntersectionObserver((entries)=>{
  entries.forEach(e=>{
    if(e.isIntersecting) e.target.classList.add('animate-in');
  });
}, {threshold:0.1});
document.querySelectorAll('.card, .stat-grid, .image-showcase').forEach(el=>observer.observe(el));
