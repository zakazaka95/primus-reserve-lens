import { readFile, writeFile } from 'node:fs/promises'
const base = 'https://raw.githubusercontent.com/primus-labs/por-demo/a83d5893634fee7379439011cb19098996d22a1e/zkvm-program/common/src/'
async function load(file) {
  const r = await fetch(base+file,{signal:AbortSignal.timeout(15000)})
  if (!r.ok) throw Error('Unable to read '+file)
  return r.text()
}
const source = await load('structs.rs')
const adapter = await load('adapter.rs')
function fields(name) {
  const body=source.split('pub struct '+name+' {')[1].split('\n}')[0]
  const result=Object.fromEntries([...body.matchAll(/^\s*pub (\w+): (.+),\s*(?:\/\/.*)?$/gm)].map(m=>[m[1],m[2]]))
  if (!Object.keys(result).length) throw Error('Unexpected Rust definition')
  return result
}
const spec = {kind:adapter.match(/pv.kind = "([^"]+)"/)[1],version:adapter.match(/pv.version = "([^"]+)"/)[1],
  root:fields('PublicValuesStruct'),meta:fields('AttestationMetaStruct')}
const out = JSON.stringify(spec,null,2)+'\n'
if (process.argv.includes('--check')) {
  if (await readFile('schema.json','utf8')!==out) throw Error('Pinned schema differs')
} else await writeFile('schema.json',out)
console.log('Upstream schema checked',spec.kind,spec.version)
