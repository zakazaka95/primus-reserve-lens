import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { compare, summary } from './compare.mjs'
import a from './before.json' with {type:'json'}
import b from './after.json' with {type:'json'}
import schema from './schema.json' with {type:'json'}
test('sample shape mirrors both upstream structs',()=>{
  assert.deepEqual(Object.keys(a),Object.keys(schema.root))
  assert.deepEqual(Object.keys(a.attestation_meta[0]),Object.keys(schema.meta))
})
test('zero, new and missing are distinct',()=>{
  const r=compare(a,b)
  assert.deepEqual(r.counts,{up:1,down:1,zero:1,steady:1,added:1,missing:1})
  assert.equal(r.rows.find(v=>v.change==='zero').delta,'-45000')
  assert.equal(r.rows.find(v=>v.change==='missing').delta,null)
  assert.equal(r.rows.find(v=>v.change==='added').start,null)
  assert.equal(r.later.spanMinutes,78)
})
test('decimal subtraction & independent sources',()=>{
  const r=compare({...a,asset_balance:{A:{X:0.1},B:{X:1}}},{...b,asset_balance:{A:{X:0.3},B:{X:0.8}}})
  assert.deepEqual(r.rows.map(v=>v.delta),['0.2','-0.2'])
})
for (const [field,value] of Object.entries({kind:'unknown',version:'2',status:1,project_id:'another',attestation_meta:[],asset_balance:{A:{X:'3'}}}))
  test('reject incompatible '+field,()=>assert.throws(()=>compare(a,{...b,[field]:value})))
test('reverse dates and ambiguous seconds',()=>{
  assert.throws(()=>compare(b,a),/older/)
  const c=structuredClone(b)
  c.attestation_meta[0].timestamp=1790100000
  assert.throws(()=>compare(a,c),/milliseconds/)
})
test('duplicate IDs, overlap and redaction',()=>{
  const c=structuredClone(a)
  c.attestation_meta.push(c.attestation_meta[0])
  const r=summary(compare(a,c))
  assert.equal(r.later.repeatedTasks,1)
  assert.equal(r.flags.length,2)
  assert.doesNotMatch(JSON.stringify(r),/Custody|example|45000|BTC|ETH|USDC/)
})
test('CI code 2 only on requested missing coverage',()=>{
  const run=(...args)=>spawnSync(process.execPath,['cli.mjs',...args]).status
  assert.equal(run('before.json','after.json'),0)
  assert.equal(run('before.json','after.json','--fail-on-gap'),2)
  assert.equal(run('after.json','before.json','--fail-on-gap'),1)
})
