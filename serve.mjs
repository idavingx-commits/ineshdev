// Wrangler runs the same Worker and D1 schema locally. No remote resources are used.
import {spawnSync,spawn} from 'node:child_process'
import {createHash,randomBytes} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
process.env.WRANGLER_SEND_METRICS='false'
process.env.WRANGLER_HIDE_BANNER='true'
const cli='node_modules/wrangler/bin/wrangler.js'
const port=process.env.PORT||'4174'
const args=['--local','--persist-to','.wrangler/preview']
function run(...params){
 const result=spawnSync(process.execPath,[cli,...params],{stdio:'inherit'})
 if(result.status!==0)process.exit(1)
}
mkdirSync('.wrangler',{recursive:true})
const file='.wrangler/local.key'
if(!existsSync(file))writeFileSync(file,randomBytes(32).toString('hex'),{mode:0o600})
const verifier=createHash('sha256').update(readFileSync(file)).digest('hex')
const schema=readFileSync('schema.sql','utf8')
writeFileSync('.wrangler/preview.sql',schema+`\nINSERT OR REPLACE INTO owner(id,verifier) VALUES(1,'${verifier}');\nDELETE FROM sessions;\nDELETE FROM limits;`)
run('d1','execute','DB',...args,'--file','.wrangler/preview.sql')
const server=spawn(process.execPath,[cli,'dev',...args,'--ip','127.0.0.1','--port',port,'--show-interactive-dev-session=false','--log-level','warn'],{stdio:'inherit'})
console.log('Local preview at http://127.0.0.1:'+port+'/')
server.on('exit',code=>process.exitCode=code??1)
