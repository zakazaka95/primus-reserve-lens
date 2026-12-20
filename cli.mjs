import { readFile } from 'node:fs/promises'
import { compare, summary } from './compare.mjs'
const args=process.argv.slice(2)
const strict=args.includes('--fail-on-gap')
const paths=args.filter(v=>v!=='--fail-on-gap')
if(paths.length!==2)throw Error('Usage: node cli.mjs before.json after.json [--fail-on-gap]')
try {
  const files = await Promise.all(paths.map(p=>readFile(p,'utf8')))
  const result=summary(compare(...files.map(s=>JSON.parse(s))))
  console.log(JSON.stringify(result,null,2))
  if(strict && result.counts.missing>0)process.exitCode=2
} catch(e) {
  console.error(e instanceof SyntaxError || e.code ? 'Unable to read public-values JSON.' : e.message)
  process.exitCode=1
}
