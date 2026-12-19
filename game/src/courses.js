/* Tidewatch dispatch book. Positions in metres. +z is chart north, +x east. */
export const league = [0, 3, 6];
export const blades = [
  {en:'Kingfisher',zh:'翠羽',cruise:34,bank:1,drain:1,armor:1,trim:'#2df9ec',body:'#0d635f'},
  {en:'Firecrest',zh:'丹翎',cruise:40,bank:1.12,drain:1.15,armor:.83,trim:'#ffb143',body:'#a12f20'},
  {en:'Moon heron',zh:'月鹭',cruise:30,bank:.9,drain:.79,armor:1.27,trim:'#a1d2ff',body:'#343179'}
];

const plans = [
  { region:'Cloudspire',site:'云阙',en:'The Vermilion Run',zh:'云门试剑',sky:'morning',
    code:'R01',kind:'race',par:67,fuel:76,wind:1.3,crest:'云',
    brief:'Pass six seals. Jade restores fuel. Gold buys time with a gust. Brake before the runway.',
    hint:'穿过六道剑门。玉门补灵、金门借风疾驰。对准跑道，提前减速。',
    start:92,route:[
      ['ring',0,92,178],['fork',5,93,406,1],['ring',-53,106,677],
      ['fork',-81,94,950,-1],['ring',12,72,1190],['ring',40,60,1460],['land',40,34,1800]
    ]},
  { region:'Bellwater',site:'鸣汐',en:'The Lost Ferryman',zh:'渡船求援',sky:'aqua',
    code:'S01',kind:'rescue',par:92,fuel:76,wind:2.7,crest:'援',
    brief:'Approach the drifting junk low and slow. Hold E over the lifeline, then carry the survivor home.',
    hint:'降低高度，慢速接近遇险渡船。在救援索上方按住 E 接人，护送伤员回港。',
    start:75,route:[
      ['ring',0,67,207],['fork',-42,58,437,-1],['ring',34,33,706],
      ['rescue',68,23,969],['ring',-12,63,1254],['ring',-46,57,1524],['land',-46,28,1840]
    ]},
  { region:'Peach Bay',site:'桃源',en:'Medicine by Moonrise',zh:'月下送药',sky:'moon',
    code:'C01',kind:'supply',par:88,fuel:62,wind:3.5,crest:'药',
    brief:'Deliver both medicine cases. Follow each drop line and hold E to release. Avoid hard turns with cargo.',
    hint:'沿投递线按住 E，把两箱药送到山庄与灯塔。载货时避开急转。',
    start:104,route:[
      ['ring',12,99,194],['drop',80,79,464],['fork',130,91,780,1],
      ['ring',65,105,1045],['drop',-57,81,1335],['ring',-112,65,1610],['land',-112,37,1970]
    ]},
  { region:'Jade Gorge',site:'翠峡',en:'Crosswind Relay',zh:'逆风飞渡',sky:'bamboo',
    code:'R02',kind:'race',par:71,fuel:57,wind:4.2,crest:'峡',
    brief:'Cut through the gorge. Gold gates push against the next turn. Hold Q to brace or fly into the wind.',
    hint:'穿越翠峡，金门侧风与下一次转向相反。按住 Q 护体，或亲自逆风修正。',
    start:98,route:[
      ['ring',0,92,191],['fork',72,80,443,1],['ring',-21,64,726],
      ['fork',-114,107,1017,-1],['ring',-25,125,1310],['ring',80,86,1581],['land',80,56,1960]
    ]},
  { region:'Cinder Hills',site:'赤岭',en:'Rain on Red Pines',zh:'赤松引雨',sky:'embers',
    code:'F01',kind:'fire',par:106,fuel:74,wind:3.2,crest:'雨',
    brief:'Skim the turquoise strip at 3–14 m. Hold E to cast water over each fire. Water cools the blade but adds weight.',
    hint:'在青色水道上方 3–14 米掠水。飞近山火时按住 E 施雨。水能冷却剑身，也会增加负重。',
    start:53,route:[
      ['ring',2,29,186],['skim',12,9,435],['fire',-33,72,788],
      ['fork',-100,77,1102,1],['skim',-75,9,1450],['fire',32,65,1835],
      ['ring',70,61,2088],['land',70,29,2430]
    ]},
  { region:'Tempest Sound',site:'惊雷湾',en:'Mayday at Sea',zh:'雷海救险',sky:'storm',
    code:'S02',kind:'rescue',par:111,fuel:72,wind:6,crest:'雷',
    brief:'Break through the squall and winch the crew. Lightning scars the wings. Brace with Q, or divert with V to refit.',
    hint:'穿过雷暴救回船员。按住 Q 能挡雷击，受损或灵气告急时按 V 可改降维修台。',
    start:85,route:[
      ['ring',0,77,182],['storm',44,60,426],['fork',6,55,706,-1],['ring',-53,38,980],
      ['rescue',-93,23,1234],['storm',-12,61,1583],['ring',65,65,1860],['land',65,35,2212]
    ]},
  { region:'Penglai',site:'蓬莱',en:'Last Light Sprint',zh:'日落蓬莱',sky:'sunset',
    code:'R03',kind:'race',par:76,fuel:63,wind:3.7,crest:'蓬',
    brief:'Climb past the high temple. Choose the last wind fork wisely. Bleed speed on the descent to Sun Gate.',
    hint:'翻过高处的仙台，选好最后一扇风门。俯冲到落日之门前要留足刹车距离。',
    start:81,route:[
      ['ring',-6,92,187],['fork',-96,125,446,-1],['ring',28,149,776],
      ['fork',111,147,1052,1],['ring',2,102,1360],['ring',-65,64,1650],['land',-65,28,2020]
    ]},
  { region:'Snow Lantern',site:'雪灯',en:'The Lantern Vigil',zh:'雪夜守灯',sky:'snow',
    code:'L01',kind:'light',par:108,fuel:74,wind:4.1,crest:'灯',
    brief:'Transfer Qi into three lost beacons with E. The flame costs 12 fuel each. Plan a jade refill or land at the refuge.',
    hint:'靠近三座灯塔并按住 E 点灯，每座消耗 12 点灵气。选择玉门补给或在驿站备降。',
    start:97,route:[
      ['light',0,91,216],['fork',-46,76,518,-1],['storm',-130,97,840],['light',-67,114,1102],
      ['fork',53,87,1425,1],['light',76,65,1724],['ring',60,68,2000],['land',60,39,2310]
    ]},
  { region:'Whitewater',site:'白浪',en:'The Broken Causeway',zh:'断桥归潮',sky:'dusk',
    code:'S03',kind:'relief',par:144,fuel:64,wind:4.8,crest:'归',
    brief:'Drop medicine. Charge the signal. Shield the pilot through the storm. Recover the last survivor before night.',
    hint:'赶在入夜前送药、点亮信标、穿过风暴、救回最后一名落水者。驿站能补气修剑。',
    start:78,route:[
      ['ring',-9,83,210],['drop',-67,74,482],['fork',-128,91,780,1],['light',-8,118,1111],
      ['storm',64,100,1395],['ring',111,68,1653],['rescue',34,23,2020],['fork',-67,56,2366,-1],
      ['ring',-130,82,2640],['land',-130,50,3000]
    ]}
];

export function laneAt(course,z) {
  const i=course.points.findIndex(a=>a.z>=z);
  if(i<0) return course.home;
  if(!i) return course.origin;
  const a=course.points[i-1], b=course.points[i], k=(z-a.z)/(b.z-a.z);
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z};
}
export const courses=plans.map(({route,start,...info},id)=>{
  const origin={x:0,y:start,z:0};
  const nodes=route.map(([kind,x,y,z,side],i)=>({kind,x,y,z,i,side:side||0}));
  const course={...info,id,origin,nodes,points:[origin,...nodes],home:nodes.at(-1)};
  const stationZ=Math.round(course.home.z*.56);
  const stationX=laneAt(course,stationZ).x;
  course.refuge={kind:'haven',x:stationX+(id%2?165:-165),y:38,z:stationZ};
  return course;
});
export const taskNames={
  ring:['Fly the seal','穿越剑门'],fork:['Choose a gate','选择风门'],storm:['Cross the squall','穿越雷暴'],
  rescue:['Winch survivor','救起遇险者'],drop:['Deliver medicine','投送药箱'],fire:['Douse wildfire','扑灭山火'],
  light:['Ignite beacon','点亮信标'],skim:['Skim for water','掠水蓄水'],land:['Land at port','返回剑港'],
  haven:['Repair & refuel','备降补给'],free:['Explore the bay','自由探索']
};
