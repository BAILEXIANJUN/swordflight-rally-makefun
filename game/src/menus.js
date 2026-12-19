import {courses,blades} from './courses.js';
import {clock} from './run-log.js';
import {reserveEstimate} from './wind-qi.js';
import {approach} from './landing.js';
import {isPad} from './checkpoints.js';
import {range} from './flight.js';

const mark=`<svg class="crest" viewBox="0 0 88 80" aria-hidden="true">
  <path d="M44 1 82 39 44 77 6 39Z M44 8 75 39 44 70 13 39Z" fill="none" stroke="currentColor" stroke-width="1.6"/>
  <path d="M44 6 49 21 47 44 84 22 76 36 51 47 76 41 67 50 47 50 46 61 50 65 44 74 38 65 42 61 41 50 21 50 12 41 37 47 12 36 4 22 41 44 39 21Z" fill="currentColor"/>
  <path d="M44 18V48" stroke="#0c4552" stroke-width="1.3"/>
</svg>`;
const glyph={
  sound:'M4 9H8L13 5V19L8 15H4Z M16 9Q19 12 16 15 M19 6Q24 12 19 18',
  mute:'M4 9H8L13 5V19L8 15H4Z M16 10L21 15 M16 15L21 10',
  pause:'M8 5V19M16 5V19',map:'M2 5 9 3 16 5 22 3V18L16 21 9 19 2 21Z M9 3V19M16 5V21',
  full:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',
  resume:'M6 4 20 12 6 20Z',camera:'M3 7H8L10 5H14L16 7H21V19H3ZM16 13A4 4 0 1 1 8 13A4 4 0 1 1 16 13'
};
const icon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${glyph[name]}" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"/></svg>`;
const medals=n=>[1,2,3].map(i=>`<span class="${i<=n?'star':'dim'}">✦</span>`).join('');
const pad=i=>String(i).padStart(2,'0');
const badgeList=[
  ['soft','Silk landing','轻落无声'],['clean','No scratches','毫发无伤'],['savior','Lifeline','渡人归岸'],
  ['mist','Rainmaker','甘霖'],['dash','Two gold gates','双金穿云'],['storm','Storm shield','以气御雷'],
  ['relay','Three realms','飞越三境'],['master','All nine dispatches','九境归航']
];
function routeChart(course,r,zh){
  const x=a=>56+516*(a.z/course.home.z),y=a=>111+a.x*.34;
  const line=course.points.map(a=>x(a)+','+y(a)).join(' ');
  const islands=course.nodes.map((a,i)=>{
    const h=((i+course.id)%2?1:-1)*58;
    return `<g transform="translate(${x(a)-25} ${y(a)+h})">
      <path class="island" d="M-26 0 -15 -11 1 -16 23 -9 25 5 14 15 -18 11 Z M-10 0 -1 -7 13 1 5 9 -11 6Z" />
    </g>`;
  }).join('');
  return `<svg class="chart" viewBox="0 0 630 220" role="img" aria-label="${zh?'航线图':'Route chart'}">
    <defs><pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M30 0H0V30" fill="none" stroke="#92ddc6" stroke-opacity=".12"/></pattern></defs>
    <rect x="0" y="0" width="630" height="220" rx="6" fill="#0f3540"/><rect width="630" height="220" fill="url(#grid)"/>
    ${islands}
    <polyline points="${line}" fill="none" stroke="#e2b66a" stroke-width="2.3" stroke-dasharray="6 4"/>
    <text x="18" y="20">${zh?'航线示意图':'ROUTE'}  ·  ${(course.home.z/1000).toFixed(2)} km</text>
    <text x="575" y="20">N →</text>
    <path d="M40 103 60 111 40 119 46 111Z" fill="#ffdf94"/>
    ${course.nodes.map((n,i)=>`<g transform="translate(${x(n)} ${y(n)})">
      <circle r="13" fill="${r&&i<r.index?'#13766e':'#14313b'}" stroke="${r&&r.index===i?'#ff9364':'#ffedbe'}" stroke-width="2"/>
      <text y="5" text-anchor="middle">${i+1}</text>
      <text x="0" y="${i%2?32:-20}" text-anchor="middle">${Math.round(n.y)}m</text></g>`).join('')}
    <g transform="translate(${x(course.refuge)} ${y(course.refuge)})">
      <path d="M-12 0H12 M0 -12V12" stroke="#5ef5ce" stroke-width="6"/>
      <text y="5" x="18">${zh?'补给台':'REFUGE'}</text>
    </g>
    ${r?`<g transform="translate(${x(r.p)} ${y(r.p)}) rotate(${r.p.yaw*180/Math.PI})"><circle r="18" stroke="#5effe0" stroke-opacity=".58" fill="none"/><path d="M13 0 -12 -8 -8 0 -12 8Z" fill="#5effe0" stroke="#051924"/></g>`:''}
  </svg>`;
}
export function interfaceFor(state){
  const {zh,screen,book,run:r}=state;
  const t=(en,cn)=>zh?cn:en;
  const best=book.best;
  const text=o=>zh?o.zh:o.en;
  const act=(code,label,key='',style='')=>`<button data-do="${code}" class="action ${style}"><span>${label}</span>${key?`<small>${key}</small>`:''}</button>`;
  const back=(parent='home')=>act(parent,t('Back','返回'),'ESC','sub');
  const xButton=(code,desc,name=code)=>`<button data-do="${code}" title="${desc}" aria-label="${desc}">${icon(name)}</button>`;
  const toolbar=screen==='air'?
    xButton('map',t('Map (Tab)','航图 (Tab)'))+xButton('camera',t('Camera (C)','视角 (C)'))+xButton('pause',t('Pause (Esc)','暂停 (Esc)')):
    `<button class="locale" data-do="lang">${t('中文','EN')}</button>`+
    xButton('sound',t('Audio (M)','声音 (M)'),book.sound?'sound':'mute')+xButton('full',t('Fullscreen','全屏'));
  const sheet=(cap,name,body,extra='')=>`<section class="sheet ${extra}"><div class="kicker">${cap}</div><h2>${name}</h2>${body}</section>`;
  const two=(a,b)=>`<div class="pair">${a}${b}</div>`;
  const title=()=>{
    return `<section class="intro">
      <div class="brand">${mark}<div><div class="kicker">${t('TIDEWATCH  /  THE THREE REALMS','云海剑司　/　归潮志')}</div>
      <span>${t('御 剑 飞 行','S W O R D F L I G H T　 R A L L Y')}</span></div></div>
      <h1>${t('Swordflight<br><em>Rally</em>','御剑<em>飞行</em>')}</h1>
      <div class="strap">${t('9 DISPATCHES　 /　3 BLADES　 /　1 RALLY','九道飞令　 /　三柄灵剑　 /　三境竞速')}</div>
      <p>${t('Trace the mountain passes. Bring the lost home before the last light leaves the water.','云间有路，风中有信。逐过千峰，在暮色落入海面之前，接他们回家。')}</p>
      <div class="start">
        ${act('rally',t('Start the rally','开启三境竞速'),'ENTER  ↗','primary')}
        ${two(act('dispatch',t('Flight board','九境任务'),'09'),act('hangar',t('Sword forge','选剑'),'03'))}
        ${two(act('free',t('Free flight','自由飞行'),'∞'),act('school',t('Flight school','飞行学堂'),'↗'))}
        <div class="links"><button data-do="book">${t('Pilot log','飞行志')}　${Object.keys(best).length}/9</button>
          <button data-do="replays">${t('Watch flights','飞行回放')}</button>
          <button data-do="settings">${t('Options','设置')}</button></div>
      </div></section>
      <div class="corner-note">${t('ACTIVE BLADE','当前灵剑')}　<b>${text(blades[book.ship])}</b></div>`;
  };
  const board=()=>{
    const id=state.selected, k=courses[id];
    return sheet(t('TIDEWATCH  /  FLIGHT BOARD','云海剑司　/　飞令'),t('Choose a dispatch','选择任务'),`
      <div class="split">
        <div class="routes">${courses.map((a,i)=>`<button class="route ${i===id?'selected':''}" data-do="select-${i}">
          <span>${pad(i+1)}</span>${text(a)}<b>${medals(best[i]?.stars||0)}</b></button>`).join('')}</div>
        <div class="mission"><div class="kicker">${t(k.region,k.site)}　/　${k.code}　/　${t('PAR','目标')} ${k.par}s</div>
          <h3>${text(k)}</h3><p>${t(k.brief,k.hint)}</p>
          ${routeChart(k,null,zh)}
          <div class="data-row"><span>${t('Starting Qi','初始灵气')}　${k.fuel}%</span><span>${t('Career best','个人最佳')}　${best[id]?.score??'—'}</span></div>
          ${two(act('fly',t('Fly mission','出发'),'ENTER','primary'),act('explore',t('Explore here','在此自由飞行'),'∞'))}
        </div></div>${back()}`,'wide');
  };
  const hangar=()=>sheet(t('TIDEWATCH  /  ARMORY','云海剑司　/　剑阁'),t('Sword forge','选择灵剑'),`
    <p>${t('Swap your blade before any sortie. Your choice also carries across the rally.','出发前随时可换剑。三境竞速途中使用同一把剑。')}</p>
    ${blades.map((b,i)=>`<button class="blade ${i===book.ship?'selected':''}" data-do="blade-${i}">
      <span style="color:${b.trim}">${mark}</span><span><b>${text(b)}</b>
      <small>${t('Cruise','巡航')} ${b.cruise} m/s　${t('Guard','防护')} ×${b.armor}　${t('Fuel use','耗灵')} ×${b.drain}</small></span>
      <i>${i===book.ship?'✓':''}</i></button>`).join('')}
      ${two(back(),act('dispatch',t('Flight board','查看任务'),'↗','primary'))}`,'left');
  function school(){
    const rows=[
      ['W / S  ·  ↑ / ↓','Climb / dive','爬升 / 俯冲'],
      ['A / D  ·  ← / →','Bank into a turn','压坡转弯'],
      [t('Drag','拖动鼠标'),'Drag to steer, release to level','拖动转向，松开回正'],
      ['Z / X','Reduce / add throttle','减小 / 增大推力'],
      ['SHIFT','Air brake · land at 17 m/s or less','持续减速，着陆不超过 17 米/秒'],
      ['SPACE','Dash · costs 10 Qi','突进，消耗 10 灵气'],
      ['Q','Hold for wind and lightning shield','按住抵御侧风和雷击'],
      ['E','Hold to winch, drop or light a beacon','按住救人、投放物资或点灯'],
      ['V / TAB','Refuge / flight chart','备降补给 / 航线图'],
      ['C / M','Camera / sound','视角 / 声音'],
      ['ESC / R','Pause / restart','暂停 / 重新开始']
    ];
    return sheet(t('FLIGHT SCHOOL  /  PILOT HANDBOOK','飞行学堂　/　操作指南'),t('Fly the blade','御剑要领'),`
      <div class="instructions">${rows.map(([key,e,z])=>`<div><kbd>${key}</kbd><span>${t(e,z)}</span></div>`).join('')}</div>
      <p>${t('Fly toward the marker. Start braking about 60 m before the runway and keep the wings level. Hold E before reaching a task zone.','跟随目标飞行。在跑道前约 60 米按住 Shift 减速，保持剑翼水平。进入救援或投放区前先按住 E。')}</p>
      ${state.training?two(act('practice',t('Practice landing','降落训练'),'↗','primary'),act('winch',t('Practice rescue','救援训练'),'↗')):''}
      ${back('back')}`,'manual');
  }
  const options=()=>{
    const toggle=(c,head,on,note)=>act(c,head+'<small>'+note+'</small>',on?t('ON','开启'):t('OFF','关闭'),on?'on':'');
    return sheet(t('TIDEWATCH  /  OPTIONS','云海剑司　/　设置'),t('Flight options','飞行设置'),
      toggle('assist',t('Course assist','航线辅助'),book.assist,t('Steady the heading and glide path when you let go.','松开方向键后，柔和修正航向和下滑道。'))+
      toggle('cast',t('Auto action','自动施法'),book.cast,t('Use E automatically where eligible. You still steer.','在有效范围内自动施法，飞行仍由你掌控。'))+
      toggle('pace',t('Personal ghost','最佳航迹'),book.pace!==false,t('Race the gold trail of your best flight on each rally course.','在竞速航线上追逐个人最佳成绩的金色剑影。'))+
      toggle('sound',t('Music and sound','音乐和声音'),book.sound,t('Harp, wind, lightning and mission cues.','弦乐、风声、雷暴和任务提示音。'))+
      toggle('quality',t('Water reflections','水面倒影'),book.quality!==false,t('The frame budget can also lower reflections.','画面过慢时，游戏也会自动关闭倒影。'))+
      act('lang',t('Language','语言'),zh?'简体中文':'English')+back('back'));
  };
  function journal(){
    return sheet(t('TIDEWATCH  /  PILOT LOG','云海剑司　/　飞行志'),t('Pilot log','飞行志'),`
      <div class="data-row"><span>${t('Sorties landed','成功着陆')}　${book.runs}</span><span>${t('Rally best','三境最高分')}　${book.league||'—'}</span></div>
      <div class="badges">${badgeList.map(([code,en,zh])=>`<b class="${book.badges.includes(code)?'won':''}">✦　${t(en,zh)}</b>`).join('')}</div>
      <div class="ledger">${courses.map((n,i)=>`<div><span>${text(n)}</span><span>${best[i]?clock(best[i].time):'—'}</span><b>${best[i]?.score||'—'}</b><span>${medals(best[i]?.stars||0)}</span></div>`).join('')}</div>${back()}`,'manual');
  }
  const movie=()=>sheet(t('FLIGHT RECORDER  /  04','飞行记录仪　/　04'),t('Watch a flight','观看回放'),
    [[t('Jade or gold','双门抉择'),0],[t('Lifeline in the rain','雷海救援'),5],[t('Fire on the ridge','赤岭引雨'),4],[t('Sunset approach','日落归航'),6]]
    .map(([label,id],i)=>act('watch-'+(i+1),label,text(courses[id]))).join('')+
    `<p>${t('These flights are steered live with a demonstration pilot. Take over any time. Practice flights do not change career records.','演示飞行由试飞员实时操纵。可随时接手，练习和演示不会改写个人纪录。')}</p>`+back());
  const paused=()=>sheet(t('HOLDING POSITION','悬停中'),text(r.course),
    `<p>${r.mode==='free'?t('Free flight · unlimited Qi. The gold radar marker points to port.','自由飞行，灵气无限。雷达边上的金色标记指向剑港。'):t(r.course.brief,r.course.hint)}</p>`+
    act('resume',t('Resume flight','继续飞行'),'ESC','primary')+
    two(act('map',t('Route chart','航线图'),'TAB'),act('log',t('Flight log','本次记录'))) +
    two(act('school',t('Controls','操作指南')),act('settings',t('Options','设置'))) +
    two(act('retry',t('Restart','重新开始'),'R'),act('home',t('Leave flight','退出飞行'))));
  const map=()=>r.mode==='free'?sheet(t('NAVIGATION  /  FREE FLIGHT','导航　/　自由飞行'),t(r.course.region,r.course.site),
    routeChart(r.course,r,zh)+
    `<div class="data-row"><span>${t('Distance flown','已飞航程')}　${(r.distance/1000).toFixed(2)} km</span>
    <span>${t('To port','距剑港')}　${Math.round(range(r.p,r.course.home))} m</span></div>
    <p>${t('Follow the gold marker on the radar to find the runway. Free flight has no fuel limit, time limit or required stops.','沿雷达边缘的金色标记寻找跑道。灵气无限，自由探索沿途岛屿，无需限时或打卡。')}</p>`+back('back'),'manual'):
    sheet(t('NAVIGATION  /  ROUTE CHART','导航　/　航线图'),text(r.course),
    routeChart(r.course,r,zh)+
    `<div class="data-row"><span>${t('Fuel now','当前灵气')}　${Math.round(r.qi)}%</span><span>${t('At port without pickups','预计着陆余量')}　${reserveEstimate(r)}%</span></div>
    <p>${t('The green cross marks a refuge. Land there to repair and refill for a 12-second penalty. Return to your last cleared objective.','绿十字为补给驿站。按 V 改降，成功后修复并补满灵气，计时加 12 秒，从上一个完成的任务点重新起飞。')}</p>`+
    (r.mode==='free'?'':act('divert',r.divert?t('Resume route','返回航线'):t('Divert to refuge','改降驿站'),'V','primary'))+back('back'),'manual');
  const log=()=>sheet(t('BLACK BOX  /  ROUTE EVENTS','飞行记录仪　/　事件'),t('Flight log','本次记录'),
    `<div class="scroll"><div class="ledger">${r.events.map(e=>`<div><span>${text(e)}</span>
    <span>${clock(e.time)}</span><b>${Math.round(e.qi)}%</b><span>+${e.value}</span></div>`).join('')}</div></div>`+back('back'),'manual');
  function loss(){
    const {p,node:n,phase}=r, free=r.mode==='free';
    const port=!free&&isPad(n.kind);
    const cap=phase==='crash'?t('BLADE DOWN  /  RESCUE','剑损　/　救援'):free?t('CHART BOUNDARY','航域边界'):t('MISSED OBJECTIVE','任务偏离');
    let tip=t(r.course.brief,r.course.hint);
    if(free)tip=t('Turn back toward the gold radar marker to find port. Pull up with W or drag upward.','向雷达边缘的金色标记转弯可找到剑港。按 W 或向上拖动就能拉起。');
    else if(!r.qi)tip=t('Choose a jade gate or divert to the refuge with V before you run out of Qi.','抵达玉门可补充灵气，也可以提前按 V 备降到驿站。');
    else if(port)tip=t('Aim for the centre stripe. Hold the brake through touchdown at 17 m/s or less, about 3 m above the deck.','对准跑道中线，保持在甲板上方约 3 米。持续按住减速，着陆时别超过 17 米/秒。');
    else if(n.kind==='rescue')tip=t('Approach at 23 m altitude. Slow below 23 m/s and hold E until the winch fills.','保持高度 23 米，减速至 23 米/秒以下，按住 E 或「施法」直至收索完成。');
    else if(n.kind==='skim')tip=t('Keep 3–14 m above the water below 43 m/s. The tank fills automatically.','飞入水道后保持高度 3–14 米，速度低于 43 米/秒，水囊会自动蓄满。');
    else if(n.kind==='fork')tip=t('Pick one opening early. Aim the white flight marker through the centre of that ring.','提早选定一侧，将白色航迹准星对准其中一扇风门的中央。');
    const extra=port?[t('Offset','中线偏差'),Math.abs(approach(p,n,r.runwayYaw).offset).toFixed(1)+' m']:[t('Qi left','剩余灵气'),Math.round(r.qi)+'%'];
    const detail=`<div class="detail"><div>${t('Airspeed','空速')}<strong>${p.speed.toFixed(1)} m/s</strong></div>
      <div>${t('Altitude','高度')}<strong>${Math.max(0,p.y).toFixed(1)} m</strong></div>
      <div>${extra[0]}<strong>${extra[1]}</strong></div></div>`;
    return sheet(cap,text(r.events.at(-1)),detail+`<p>${tip}</p>`+
      act('recover',free?t('Return to departure','回到出发点'):t('Return to last checkpoint','返回上一任务点'),free?'ENTER':phase==='crash'?'+12 s':'+7 s','primary')+
      two(act('retry',t('Restart','重新开始'),'R'),act('home',t('Leave flight','返回主界面'))));
  }
  const haven=()=>sheet(t('REFUGE  /  TOUCHDOWN','停靠　/　归航台'),t('Port of refuge','补给驿站'),
    `<p>${t('Full repair and fuel. Launch from your last safe point with a 12-second penalty.','补满灵气，修复剑体。计时增加 12 秒，从上一任务点起飞。')}</p>`+
    act('resupply',t('Refit and launch','整备起飞'),'ENTER','primary')+act('home',t('Return home','回主界面')));
  function report(){
    const leg=r.legs.at(-1),touch=leg.touch;
    const rank=leg.stars===3?'S':leg.stars===2?'A':'B';
    const name=r.mode==='rally'?(r.split?t('Stage clear','赛段完成'):t('Rally complete','三境通关')):t('Mission complete','任务完成');
    const dispatch=state.trainingRun?t('PRACTICE','练习'):t(r.course.region,r.course.site);
    const ranks=r.legs.map((l,i)=>`<div class="report-row"><span>${i+1}　${t(courses[l.id].region,courses[l.id].site)}</span><span>${clock(l.time)}</span><b>${l.score}</b></div>`).join('');
    return sheet(t('TOUCHDOWN  /  ','成功着陆　/　')+dispatch,name,`
      <div class="grade"><div class="rank">${rank}</div>
        <div><strong>${r.legs.reduce((v,k)=>k.score+v,0)}</strong><br><span>${t('POINTS','得分')}　${medals(leg.stars)}</span></div>
        <div class="right"><b>${leg.grade}/100</b><small>${t('LANDING','着陆评分')}</small></div>
      </div>
      <div class="receipts">${ranks}</div>
      <div class="detail"><div>${t('Airspeed','落地速度')}<strong>${touch.speed.toFixed(1)} m/s</strong></div>
      <div>${t('Sink rate','下降率')}<strong>${touch.sink.toFixed(1)} m/s</strong></div>
      <div>${t('Offset','中线偏差')}<strong>${Math.abs(touch.offset).toFixed(1)} m</strong></div></div>
      <div class="data-row"><span>${t('QI','灵气')}　${Math.round(r.qi)}%</span><span>${t('HULL','剑体')}　${Math.round(r.hull)}%</span>
        <span>${r.newBest?t('PERSONAL BEST','个人最佳'):'+'+r.penalty+' s'}</span></div>
      ${r.split?two(act('next',t('Next leg','下一赛段'),'↗','primary'),act('pit',t('Full refit','全部整备'),'+9 s')):
        act('retry',t('Fly again','再飞一次'),'ENTER','primary')}
      ${two(act('log',t('Flight log','本次记录')),act('home',t('Home','回主界面')))}
    `,'results');
  }
  const pages={title,dispatch:board,school,hangar,settings:options,book:journal,replays:movie,pause:paused,map,log,loss,haven,report};
  return {panel:pages[screen]?.()||'',tools:toolbar};
}
