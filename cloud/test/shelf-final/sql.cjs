// Disposable test/server.mjs only. Count statement executions without retaining SQL, bindings, or rows.
const {DatabaseSync}=require('node:sqlite');
const proto=Object.getPrototypeOf(new DatabaseSync(':memory:').prepare('SELECT 1'));
const totals={get:0,run:0,all:0};
for(const name of Object.keys(totals)){
  const fn=proto[name];
  proto[name]=function(...args){totals[name]++;return fn.apply(this,args)};
}
const http=require('node:http');
const end=http.ServerResponse.prototype.end;
http.ServerResponse.prototype.end=function(...args){
  if(this.req.url.startsWith('/api/'))console.log('sql',this.req.url.split('?')[0],JSON.stringify(totals));
  return end.apply(this,args);
};
