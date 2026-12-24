const fs=require('node:fs'),{join}=require('node:path'),{execFileSync}=require('node:child_process')
for(const f of fs.readdirSync(__dirname).filter(n=>/^(test-.+|verify)\.cjs$/.test(n))){
 execFileSync(process.execPath,[join(__dirname,f)],{cwd:join(__dirname,'../website'),stdio:'inherit'})
}
