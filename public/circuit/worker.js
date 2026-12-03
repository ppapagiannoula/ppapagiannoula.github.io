let runtime;
async function initialize(){
  importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js');
  const py=await loadPyodide({indexURL:'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/'});
  const response=await fetch('solver.py');
  if(!response.ok)throw Error('Solver unavailable');
  py.runPython(await response.text());
  return py;
}
self.onmessage=async ({data})=>{
  try {const py=await (runtime??=initialize());
    py.globals.set('payload',JSON.stringify(data.payload));
    const started=performance.now();
    const result=JSON.parse(py.runPython('solve(payload)'));
    self.postMessage({id:data.id,result,executionMs:performance.now()-started});
  }catch(e){self.postMessage({id:data.id,error:String(e)});}
};
