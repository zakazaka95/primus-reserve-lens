import { $, put, make, save } from './ui.mjs'
import { compare, summary } from './compare.mjs'
import first from './before.json'
import second from './after.json'
const fmt = x => x==null?'—':Number(x).toLocaleString('en-US',{maximumSignificantDigits:17})
const labels={missing:'Missing',added:'New',zero:'Now zero',up:'Higher',down:'Lower',steady:'Steady'}
const formatTime=t=>new Date(t).toISOString().slice(0,16).replace('T',' ')+' UTC'
let result,sequence=0
function draw() {
  const {rows,counts,earlier,later,flags}=result
  const totals=[rows.length,counts.up+counts.down+counts.zero,counts.missing,counts.added]
  totals.forEach((t,i)=>put('#v'+i,t))
  const filter=$('#filter').value
  const chosen=rows.filter(r=>filter==='all'||(filter==='gaps'&&['missing','added'].includes(r.change))||
    (filter==='changed'&&['zero','up','down'].includes(r.change)))
  $('#rows').replaceChildren(...chosen.map(r=>{
    const row=make('tr')
    const desc=make('td',r.asset)
    desc.append(make('small',r.source))
    const diff=make('td',(Number(r.delta)>0?'+':'')+fmt(r.delta),r.change)
    const badge=make('td')
    badge.append(make('span',labels[r.change],r.change))
    row.append(desc,make('td',fmt(r.start)),make('td',fmt(r.end)),diff,badge)
    return row
  }))
  $('#nothing').hidden=chosen.length>0
  $('#flags').replaceChildren(...flags.map(f=>make('p',f,'note warn')))
  $('#observation').replaceChildren(...[earlier,later].map((s,i)=>{
    const panel=make('div',null,'obs')
    const line=make('div',null,'line')
    line.append(make('span',i?'Later':'Earlier','kicker'),make('b',fmt(+s.spanMinutes.toFixed(2))+' min'))
    const bar=make('div',null,'bar')
    const width=100*s.spanMinutes/Math.max(earlier.spanMinutes,later.spanMinutes,0.00001)
    const fill=make('div')
    fill.style.width=width+'%'
    bar.append(fill)
    panel.append(line,bar,make('small',formatTime(s.last)),make('p',s.tasks+' tasks · '+s.reports+' reports · '+s.sources+' sources','note'))
    return panel
  }))
}
function show(a,b,title) {
  result=compare(a,b)
  $('#filter').value='all'
  put('#mode',title)
  put('#error','')
  $('#results').hidden=false
  draw()
}
function reset() {
  sequence++
  for(const input of document.querySelectorAll('input'))input.value=''
  show(first,second,'Illustrative data')
}
async function load() {
  const current=++sequence
  $('#results').hidden=true
  result=undefined
  const files=[$('#a'),$('#b')].map(v=>v.files[0])
  if(files.some(x=>!x))return put('#error','Select both publications to compare them.')
  if(files.some(x=>x.size>2000000))return put('#error','Maximum size is 2 MB per file.')
  try {
    const items=await Promise.all(files.map(f=>f.text().then(JSON.parse)))
    if(sequence===current)show(...items,'Local files')
  } catch(e) {
    if(sequence===current)put('#error',e instanceof SyntaxError || e instanceof DOMException?'Could not read both JSON files.':e.message)
  }
}
$('#filter').onchange=draw
$('#reset').onclick=reset
$('#download').onclick=()=>save('coverage-summary.json',summary(result))
$('#a').onchange=load
$('#b').onchange=load
$('#sampleA').onclick=()=>save('before.json',first)
$('#sampleB').onclick=()=>save('after.json',second)
reset()
