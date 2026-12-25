'use strict'
const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const portal='https://jiuricw.github.io'
const linked=/^https:\/\/(?:[a-z0-9]+(?:-[a-z0-9]+)*\.trycloudflare\.com|[a-z0-9]{8,40}\.app\.lhr\.life)$/
const apiFile='https://raw.githubusercontent.com/jiuricw/toko-classroom/main/live.json'
const dial=$('connection'),joinLinks=all('[data-join]')
let origin='',epoch=0,checked=0,connecting=false
async function get(url,ms=5000,binary=false){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),ms)
 try{
  const r=await fetch(url,{cache:'no-store',credentials:'omit',signal:controller.signal,redirect:'error',referrerPolicy:'no-referrer'})
  if(!r.ok)throw Error('unavailable')
  if(binary){
   if(!r.headers.get('content-type')?.includes('presentationml'))throw Error('unexpected response')
   return await r.blob()
  }
  return await r.json()
 }finally{clearTimeout(timer)}
}
function updateConnection(){
 const state=origin?'online':connecting?'waiting':'offline'
 document.body.dataset.state=state
 document.querySelector('.status span').textContent=origin?'课堂在线':connecting?'正在连接':'仅展示模式'
 joinLinks.forEach(a=>a.href=origin?origin+'/':'#help')
 $('message').textContent=origin?'授课电脑在线。进入完整课堂需要授课人访问码，公开体验无需登录。':
   connecting?'正在检查授课电脑。你也可以直接体验下方的公开课。':'暂时无法连接授课电脑。示范课、互动板书和示例课件仍可使用。授课人可在电脑上启动「在线课堂」后重试。'
 $('retry').textContent=origin?'进入课堂':connecting?'检查中…':'重新检查'
 $('retry').disabled=connecting&&!origin
}
async function check(){
 if(connecting)return
 connecting=true
 const run=++epoch
 updateConnection()
 const tryHost=async address=>{
  if(!linked.test(address))throw Error('invalid host')
  const health=await get(address+'/healthz',10500)
  if(health.service!=='toko'||health.showcase!==1)throw Error('unexpected service')
  return address
 }
 const lookup=async path=>{
  const data=await get(path+'?t='+Date.now(),4500)
  return tryHost(data.classroom)
 }
 try{
  let host
  if(linked.test(location.origin))host=await tryHost(location.origin)
  else if(location.origin===portal){
   // On a tunnel change Pages can lag behind main. Keep the second request optional.
   host=await Promise.any([lookup('./live.json'),(async()=>{
    await new Promise(resolve=>setTimeout(resolve,1500))
    if(run!==epoch||!connecting)throw Error('resolved')
    return lookup(apiFile)
   })()])
  }else host=await lookup('./live.json')
  if(run===epoch)origin=host
 }catch{if(run===epoch)origin=''}
 finally{if(run===epoch){checked=Date.now();connecting=false;updateConnection()}}
}
function showStatus(){
 if(!dial.open)dial.showModal()
 if(!origin||Date.now()-checked>30000)check()
}
joinLinks.forEach(a=>a.addEventListener('click',e=>{
 if(!origin||Date.now()-checked>120000){e.preventDefault();showStatus()}
}))
all('[data-connect]').forEach(b=>b.onclick=showStatus)
$('retry').onclick=()=>origin?location.assign(origin+'/'):check()
dial.querySelector('.close').onclick=dial.querySelector('a').onclick=()=>dial.close()
dial.onclick=e=>{
 const r=dial.getBoundingClientRect()
 if(e.target===dial&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dial.close()
}
window.addEventListener('online',check)
window.addEventListener('pageshow',e=>{if(e.persisted)check()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-checked>30000)check()})
setInterval(()=>{if(!document.hidden&&Date.now()-checked>(origin?90000:40000))check()},15000)
check()

const nav=$('menu'),menuBtn=$('menuButton')
function menu(open){nav.classList.toggle('open',open);menuBtn.setAttribute('aria-expanded',open)}
menuBtn.onclick=()=>menu(!nav.classList.contains('open'))
document.addEventListener('click',e=>{if(!menuBtn.contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const anchors=all('#menu a')
function mark(){
 let index=0
 for(let i=1;i<anchors.length;i++)if($(anchors[i].hash.slice(1)).getBoundingClientRect().top<=115)index=i
 if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-3)index=anchors.length-1
 anchors.forEach((a,i)=>{if(i===index)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
}
window.addEventListener('scroll',mark,{passive:true})
window.addEventListener('resize',mark)
mark()

const film=$('lesson'),play=$('screenPlay')
let audio=null
function hush(){
 if(!audio)return
 const {player,btn,label}=audio
 audio=null
 player.pause()
 btn.setAttribute('aria-pressed','false')
 btn.lastElementChild.textContent=label
}
all('[data-sound]').forEach(btn=>btn.onclick=async()=>{
 const same=audio?.btn===btn
 hush()
 if(same)return
 film.pause()
 const player=new Audio('./'+btn.dataset.sound+'.mp3')
 audio={player,btn,label:btn.lastElementChild.textContent}
 btn.setAttribute('aria-pressed','true')
 btn.lastElementChild.textContent='停止试听'
 $('voiceStatus').textContent=''
 player.onended=()=>{if(audio?.player===player)hush()}
 try{await player.play()}catch{
  if(audio?.player===player){
   hush()
   btn.lastElementChild.textContent='重新试听'
   $('voiceStatus').textContent='语音加载失败，请重试'
  }
 }
})
film.controls=false
film.onplay=()=>{hush();play.hidden=true;film.controls=true}
film.onended=()=>{film.controls=false;play.hidden=false;film.currentTime=0}
film.onerror=()=>{film.controls=true;play.hidden=true}
function playLesson(){
 hush()
 play.hidden=true
 film.controls=true
 if(film.error)film.load()
 film.play().catch(()=>{film.controls=true})
}
const tabs=all('[role=tab]')
function switchTab(index,jump=true){
 film.pause()
 hush()
 tabs.forEach((tab,i)=>{
  tab.setAttribute('aria-selected',i===index)
  tab.tabIndex=i===index?0:-1
  $('panel-'+i).hidden=i!==index
 })
 if(jump)$('experience').scrollIntoView({block:'start'})
}
tabs.forEach((tab,i)=>{
 tab.onclick=()=>switchTab(i)
 tab.onkeydown=e=>{
  const n={ArrowLeft:(i+4)%5,ArrowRight:(i+1)%5,Home:0,End:4}[e.key]
  if(n===undefined)return
  e.preventDefault();switchTab(n,false);tabs[n].focus()
 }
})
all('[data-next]').forEach(btn=>btn.onclick=()=>switchTab(Number(btn.dataset.next)))
play.onclick=playLesson
$('watch').onclick=()=>{switchTab(0);playLesson()}

const num=n=>n.toLocaleString('zh-CN')
function plot(){
 const n=$('sales').valueAsNumber,profit=12*n-3600
 $('cups').textContent=n+' 杯'
 $('formula').textContent='收入 '+num(n*20)+' 元 − 总成本 '+num(n*8+3600)+' 元'
 $('net').classList.toggle('loss',profit<0)
 $('net').textContent=profit===0?'刚好保本 · 0 元':(profit<0?'亏损 ':'盈利 ')+num(Math.abs(profit))+' 元'
 $('sales').setAttribute('aria-valuetext',n+' 杯，'+$('net').textContent)
 $('hair').setAttribute('transform','translate('+(57+n*.82)+' 0)')
 $('incPoint').setAttribute('cy',232-.42*n)
 $('costPoint').setAttribute('cy',156.4-.168*n)
}
$('sales').oninput=plot
plot()
const qa=[
 ['price','为什么不能用 3,600 除以 20？','别忘了，每卖一杯，先要花 8 元买咖啡豆、牛奶和杯子。能用来付房租的，只有剩下的 12 元。','咖啡店的盈亏平衡点 · 第 2 页'],
 ['rent','总成本线为什么不从零开始？','假设今天一杯也没卖，房租照样要付。所以，销量为零的时候，总成本就已经有 3,600 元了。','咖啡店的盈亏平衡点 · 第 5 页'],
 ['extra','如果今天卖出 350 杯呢？','300 杯刚好保本。再卖 50 杯，每杯多赚 12 元。50 乘 12，今天就能赚 600 元。','咖啡店的盈亏平衡点 · 第 7 页'],
 ['sunk','追问一下，什么是沉没成本？','如果这笔钱已经花了，无论你接下来怎么选，都拿不回来，它就是沉没成本。比如上周买的那张不能退款的会员卡。','机会成本与沉没成本 · 第 3 页']
]
qa.forEach(([id,q,a,ref],i)=>{
 const btn=document.createElement('button')
 btn.textContent=q
 $('prompts').append(btn)
 btn.onclick=()=>{
  hush()
  for(const b of $('prompts').children)b.setAttribute('aria-pressed',b===btn)
  $('question').textContent=q;$('reply').textContent=a;$('source').textContent='课件依据 · '+ref
  document.querySelector('.sound').dataset.sound=id
  if(matchMedia('(max-width:930px)').matches)document.querySelector('.answer').scrollIntoView({block:'nearest'})
 }
})
$('prompts').firstElementChild.click()

const prices=[20,18],quiz=$('exercise'),feedback=$('result')
let current=0,token=0,historyData
const empty=()=>({tries:0,hint:false,correct:false,guess:'',message:''})
function report(){
 const [solo,assisted,review]=[
  h=>h.correct&&!h.hint&&h.tries===1,
  h=>h.correct&&(h.hint||h.tries>1),
  h=>!h.correct&&h.tries>0
 ].map(fn=>historyData.filter(fn).length)
 $('independent').textContent=solo;$('guided').textContent=assisted;$('review').textContent=review
 $('records').replaceChildren()
 historyData.forEach((h,i)=>{
  const row=document.createElement('div'),tag=document.createElement('span')
  row.className='record'
  row.textContent=(i?'变式':'原题')+' · 单价 '+prices[i]+' 元'
  tag.textContent=h.correct?(h.hint||h.tries>1?'提示后答对':'独立答对'):h.tries?'待复习':h.hint?'已看提示':'尚未作答'
  row.append(tag);$('records').append(row)
 })
 $('advice').textContent=review?'先把每杯售价和变动成本分开，再看还剩多少元能用来付房租。拖动板书里的滑块，找出收入刚好等于总成本的那一点。':
  solo+assisted===0?'先试试保本销量练习。这里会分别记录独立答对、提示后答对和待复习的题目。':
  solo+assisted===1?'已经解出一题。再试试另一种定价，看看为什么降价后要多卖一些才能保本。':
  assisted?'两题都已解决。再想一想，如果每天固定成本增加 120 元，两种定价下分别要多卖几杯？':'两题都独立答对了。试着解释一下，同样卖出 350 杯，为什么两种定价会带来不同的盈亏？'
 $('backQuiz').textContent=solo+assisted===2?'回看练习 →':'去做练习 →'
}
function loadQuestion(i){
 current=i;token++
 const h=historyData[i]
 $('quizLabel').textContent=i?'变式练习 · 降价后的销量':'随堂练习 · 保本销量'
 $('qCount').textContent='0'+(i+1)+' / 02'
 $('problem').textContent='咖啡每杯卖 '+prices[i]+' 元，每杯变动成本 8 元，每天固定成本 3,600 元。每天至少要卖多少杯才能保本？'
 $('guess').value=h.guess
 $('guess').disabled=quiz.querySelector('button').disabled=$('hint').disabled=h.correct
 feedback.classList.toggle('right',h.correct)
 feedback.textContent=h.message
 $('another').firstChild.nodeValue=i?'回看原题 ':'换个条件 '
}
function reset(){historyData=[empty(),empty()];loadQuestion(0);report()}
function fallback(p,n){
 const margin=p-8,gap=n*margin-3600
 if(!gap)return {correct:true,feedback:'算对了！每杯能留下 '+margin+' 元。3,600 ÷ '+margin+' = '+n+' 杯。'}
 return {correct:false,feedback:n===3600/p?'你是不是用固定成本除以售价了？先扣去每杯 8 元的变动成本，再算一次。':n===margin?'你算出的是每杯贡献，还需用固定成本除以这个数。':gap<0?'还差 '+num(-gap)+' 元才能保本。每杯能贡献 '+margin+' 元，再试试。':'已经盈利 '+num(gap)+' 元了。试着把销量减少到刚好保本。'}
}
quiz.onsubmit=async e=>{
 e.preventDefault()
 const value=$('guess').value.trim(),h=historyData[current]
 if(h.correct||!/^\d{1,5}$/.test(value))return
 const p=prices[current],id=++token
 h.guess=value
 quiz.querySelector('button').disabled=$('guess').disabled=$('hint').disabled=true
 feedback.textContent='正在验算…'
 let result=fallback(p,Number(value))
 if(origin)try{
  const r=await get(origin+'/demo/grade/'+p+'/'+Number(value),4400)
  if(r.correct===result.correct&&typeof r.feedback==='string'&&r.feedback.length<220)result=r
 }catch{}
 if(token!==id)return
 h.correct=result.correct;h.message=result.feedback;h.tries++
 loadQuestion(current);report()
 if(!h.correct){$('guess').focus({preventScroll:true});$('guess').select()}
}
$('hint').onclick=()=>{
 const h=historyData[current]
 h.hint=true
 feedback.textContent=h.message='把每杯 '+prices[current]+' 元的售价减去 8 元，再想一想，多少个这样的差额能凑够 3,600 元？'
 report()
}
$('another').onclick=()=>loadQuestion(1-current)
$('backQuiz').onclick=()=>{loadQuestion(Math.max(0,historyData.findIndex(h=>!h.correct)));switchTab(3)}
$('clear').onclick=reset
reset()

const key=()=>$('topic').value+'-'+$('length').value
let examples,slide=0
function page(index){
 if(!examples)return
 const pages=examples[key()]
 slide=Math.min(Math.max(index,0),pages.length-1)
 const data=pages[slide]
 for(const name of ['phase','idea','ask','example'])$(name).textContent=data[name]
 $('slideTitle').textContent=data.title
 $('pageNum').textContent='第 '+(slide+1)+' 页，共 '+pages.length+' 页'
 $('slideNum').textContent=String(slide+1).padStart(2,'0')+' / '+String(pages.length).padStart(2,'0')
 $('progress').style.setProperty('--percent',100*(slide+1)/pages.length+'%')
 $('prev').disabled=!slide
 $('next').disabled=slide===pages.length-1
}
$('topic').onchange=$('length').onchange=()=>{page(0);$('fileStatus').textContent=''}
$('prev').onclick=()=>page(slide-1)
$('next').onclick=()=>page(slide+1)
fetch('./examples.json').then(r=>r.json()).then(rows=>{examples=rows;page(0)}).catch(()=>{
 $('slideTitle').textContent='预览加载失败，可以直接下载课件。'
 $('prev').disabled=$('next').disabled=true
})
$('download').onclick=async()=>{
 const file=key()+'.pptx',name='EcoMan-'+$('topic').selectedOptions[0].textContent+'-'+$('length').value+'页.pptx'
 const anchor=document.createElement('a')
 let objectURL
 $('download').disabled=$('topic').disabled=$('length').disabled=true
 $('fileStatus').textContent='正在准备课件…'
 try{
  if(origin)try{
   const blob=await get(origin+'/demo/deck/'+file,9200,true)
   objectURL=URL.createObjectURL(blob)
  }catch{}
  anchor.href=objectURL||'./'+file;anchor.download=name
  document.body.append(anchor);anchor.click()
  $('fileStatus').textContent=objectURL?'授课电脑已导出课件，下载已发起。':'已发起示例课件下载。'
 }finally{
  anchor.remove()
  if(objectURL)setTimeout(()=>URL.revokeObjectURL(objectURL),60000)
  $('download').disabled=$('topic').disabled=$('length').disabled=false
 }
}
