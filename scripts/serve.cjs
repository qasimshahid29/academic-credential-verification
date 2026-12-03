const http=require("node:http"), fs=require("node:fs"), path=require("node:path");
const root=path.resolve(__dirname,"../web");
const port=Number(process.env.PORT || 4173);
const types={".js":"application/javascript", ".css":"text/css", ".html":"text/html; charset=utf-8",".json":"application/json",".pdf":"application/pdf"};
http.createServer((req,res)=>{
  let pathname;
  try{pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);}catch{res.writeHead(400).end();return;}
  const file=path.resolve(root,"."+ (pathname==="/"?"/index.html":pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end("File not found");return;}
    res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
    res.end(data);
  });
}).listen(port,"127.0.0.1",()=>console.log("Open http://127.0.0.1:"+port+" in your browser. Keep this window open.")).on("error",e=>{console.error(e.message);process.exitCode=1;});
