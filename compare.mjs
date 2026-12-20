import Decimal from 'decimal.js'
import schema from './schema.json' with {type:'json'}
const record = x => x != null && typeof x === 'object' && !Array.isArray(x)
const name = x => typeof x === 'string' && x.trim().length && x.length <= 200
function requireFields(recordValue, fields) {
  if (!record(recordValue) || !Object.keys(fields).every(k=>Object.hasOwn(recordValue,k)))
    throw Error('Expected the complete Primus public-values schema.')
}
function inspect(s) {
  requireFields(s,schema.root)
  if(s.kind!==schema.kind || s.version!==schema.version) throw Error('Expected asset-balance v'+schema.version+'.')
  if (s.status!==0) throw Error('Publication has a nonzero status. Resolve it before comparing.')
  if (!name(s.project_id) || !record(s.asset_balance)) throw Error('Invalid project or balance map.')
  if(!Array.isArray(s.attestation_meta) || !s.attestation_meta.length) throw Error('No observation time available.')
  const ids=new Set(), reports=new Set()
  let first=Infinity,last=0
  for(const m of s.attestation_meta) {
    requireFields(m,schema.meta)
    if(![m.task_id,m.attestor,m.report_tx_hash].every(name) || !Array.isArray(m.base_urls) ||
       !m.base_urls.every(v=>typeof v==='string')) throw Error('Incomplete attestation metadata.')
    if(!Number.isSafeInteger(m.timestamp) || m.timestamp < 1e12 || m.timestamp > 8640000000000000)
      throw Error('Expected a modern timestamp in milliseconds.')
    ids.add(m.task_id)
    reports.add(m.report_tx_hash)
    first=Math.min(first,m.timestamp)
    last=Math.max(last,m.timestamp)
  }
  let cells=0
  for(const [source,balances] of Object.entries(s.asset_balance)) {
    if(!name(source)||!record(balances))throw Error('Invalid balance source.')
    for(const [symbol,amount] of Object.entries(balances)) {
      if(!name(symbol)||!Number.isFinite(amount))throw Error('Invalid asset name or amount.')
      if(++cells>5000)throw Error('Maximum 5,000 balances per publication.')
    }
  }
  return {first,last,spanMinutes:(last-first)/60000,tasks:ids.size,reports:reports.size,
    repeatedTasks:s.attestation_meta.length-ids.size,sources:Object.keys(s.asset_balance).length,cells}
}
const union = (a,b) => [...new Set([...Object.keys(a),...Object.keys(b)])].sort()
export function compare(before,after) {
  const earlier=inspect(before), later=inspect(after)
  if(before.project_id!==after.project_id)throw Error('Publications refer to different projects.')
  if(later.last<earlier.last)throw Error('The second publication is older. Swap the files.')
  const rows=[], flags=[]
  const left=before.asset_balance, right=after.asset_balance
  for(const source of union(left,right)) {
    const a=Object.hasOwn(left,source)?left[source]:{}
    const b=Object.hasOwn(right,source)?right[source]:{}
    for(const asset of union(a,b)) {
      const start=Object.hasOwn(a,asset)?a[asset]:null, end=Object.hasOwn(b,asset)?b[asset]:null
      const delta=start===null||end===null ? null : new Decimal(end).minus(start).toString()
      const change=start===null?'added':end===null?'missing':delta==='0'?'steady':end===0?'zero':end>start?'up':'down'
      rows.push({source,asset,start,end,delta,change})
    }
  }
  const counts = {added:0,missing:0,steady:0,zero:0,up:0,down:0}
  for (const row of rows) counts[row.change]++
  if(counts.missing) flags.push('Missing entries have no reported end balance. Ask whether coverage changed.')
  if(later.first<=earlier.last)flags.push('Observation windows overlap. Check for reused observations.')
  if(earlier.repeatedTasks || later.repeatedTasks)flags.push('At least one task ID appears more than once in a publication.')
  return {earlier,later,counts,flags,rows}
}
// Redact source labels, asset names and amounts. Keep only aggregate statistics.
export function summary(result) {
  const {earlier,later,counts,flags}=result
  return {schema:schema.kind+' '+schema.version,earlier,later,counts,flags}
}
