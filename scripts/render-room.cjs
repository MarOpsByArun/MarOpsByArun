/* Generates an animated, timestamped README snapshot. No music is loaded. */
const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.resolve(__dirname,'..');
const SOURCE=path.resolve(process.env.ROOM_SOURCE_DIR||path.join(ROOT,'.room-source','room'));
const {context,API}=require(path.join(SOURCE,'weather.js'));
const {render}=require(path.join(SOURCE,'scene.js'));
const START='<!-- COLOGNE_ROOM_START -->',END='<!-- COLOGNE_ROOM_END -->';
function makeBlock(stamp,label){
 const image='https://raw.githubusercontent.com/MarOpsByArun/MarOpsByArun/main/assets/room.gif?v='+stamp;
 const live='https://maropsbyarun.github.io/hubspot-lifecycle-stage-automation/room/';
 return START+'\n<a href="'+live+'"><img src="'+image+'" width="100%" alt="Animated room in Cologne. Snapshot: '+label+'." /></a>\n\n[**Enter my room →**]('+live+') · Cologne snapshot: **'+label+'**. Refreshes approximately every 15 minutes; open the room for live conditions.\n'+END;
}
async function getWeather(){
 for(let i=0;i<2;i++){
  try{const response=await fetch(API,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('HTTP '+response.status);const data=await response.json();if(!data.current||typeof data.current.weather_code!=='number')throw Error('Invalid weather response');return data;}
  catch(error){console.warn('Weather unavailable: '+error.message);}
 }
 return null;
}
async function main(){
 const weather=await getWeather(),now=Date.now(),state=context(now,weather,'live');
 const canvas=createCanvas(800,384),ctx=canvas.getContext('2d');
 const cover=await loadImage(path.join(SOURCE,'sunflower-cover.jpg'));
 const photo=await loadImage(path.join(SOURCE,'cologne-cathedral.webp'));
 const label=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Berlin',day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZoneName:'short'}).format(new Date(now));
 const description=({clear:'Clear',cloudy:'Cloudy',overcast:'Overcast',snow:'Snow',rain:'Rain',fog:'Fog',storm:'Storm',unknown:'Weather unavailable'})[state.weather];
 const weatherLabel=state.live?description+' · '+Math.round(state.temperature)+'°C':'Weather unavailable · estimated daylight';
 fs.mkdirSync(path.join(ROOT,'assets'),{recursive:true});
 const output=path.join(ROOT,'assets','room.gif');
 const filter='fps=12,split[a][b];[a]palettegen=max_colors=112:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=3';
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate','12','-c:v','mjpeg','-i','-','-filter_complex',filter,'-loop','0',output],{stdio:['pipe','inherit','inherit']});
 let error;ff.stdin.on('error',e=>error=e);const done=once(ff,'close');
 for(let f=0;f<72;f++){
  render(ctx,f/12,state,cover,photo);
  ctx.fillStyle=state.day?'#eee8d8':'#35464b';ctx.fillRect(0,360,800,24);
  ctx.fillStyle=state.day?'#3e5e5d':'#dce4d1';ctx.font='12px "DejaVu Sans", sans-serif';ctx.textBaseline='middle';ctx.textAlign='left';
  ctx.fillText('Cologne · '+label,12,373);ctx.textAlign='right';ctx.fillText(weatherLabel,788,373);
  if(error)throw error;if(!ff.stdin.write(canvas.toBuffer('image/jpeg',96)))await once(ff.stdin,'drain');
 }
 ff.stdin.end();const [code]=await done;if(code!==0)throw Error('GIF encoder exited '+code);
 const status={generated_at:new Date(now).toISOString(),cologne_time:label,timezone:'Europe/Berlin',weather:state.live?description:'unavailable',temperature_c:state.live?state.temperature:null,weather_sample_at:state.live?new Date(weather.current.time*1000).toISOString():null,refresh_target_minutes:15,warning:'Generated snapshot; scheduling and image caching can delay updates.'};
 fs.writeFileSync(path.join(ROOT,'assets','room-status.json'),JSON.stringify(status,null,2)+'\n');
 const readme=path.join(ROOT,'README.md');let md=fs.readFileSync(readme,'utf8');
 if(!md.includes(START)||!md.includes(END))throw Error('README room markers are missing; refusing to overwrite other content');
 const start=md.indexOf(START),end=md.indexOf(END)+END.length;
 md=md.slice(0,start)+makeBlock(String(Math.floor(now/60000)),label)+md.slice(end);
 fs.writeFileSync(readme,md);console.log(JSON.stringify(status,null,2));
}
main().catch(error=>{console.error(error);process.exit(1);});
