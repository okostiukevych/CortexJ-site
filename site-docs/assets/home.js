const release='1.0.4';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],docs="./docs/",arrow='<svg><use href="#out"/></svg>';
$('#year').textContent=new Date().getFullYear();
const plat=[['Data','data'],['Experiments','experiments'],['Lab & Notebook','lab'],['Tensor & Autograd','tensor'],['Train & PEFT','training'],['Research & NN','research']];
$('#platform-menu').innerHTML+=plat.map(([title,link])=>'<a href="'+docs+'platform/' + link + '/">'+title+arrow+'</a>').join('');
function menu(on){$('.hamburger').setAttribute('aria-expanded',on);$('.links').classList.toggle('open',on);if(!on)$('details').open=false}
$('.hamburger').onclick=()=>menu(!$('.links').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('nav')||e.target.closest('a'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if($('.links').classList.contains('open'))$('.hamburger').focus();else if($('details').open)$('summary').focus();menu(false)}});
const providers=[
['llama.cpp','Local GGUF inference via llama-server','local','llamacpp'],
['Ollama','Chat and embeddings over the Ollama API','server','ollama'],
['ONNX Runtime','Embeddings and classification on CPU','local','onnx-runtime'],
['ONNX Runtime GenAI','In-process text generation with native bindings','local','onnx-runtime-genai'],
['Apple MLX','Local generation on Apple Silicon','local','apple-mlx'],
['OpenVINO','Generation and embeddings via OVMS','server','intel-openvino-genai-ovms'],
['Triton / KServe V2','Tensor inference and Triton generation','server','triton-kserve-v2'],
['OpenAI-compatible API','Hosted or self-managed inference servers','server','openai-compatible-remote'],
['LiteRT','On-device inference with LiteRT-LM','edge','google-litert-litert-lm'],
['ExecuTorch','Portable PyTorch models in .pte format','edge','meta-executorch']];
$('.runtime-list').innerHTML=providers.map(([name,desc,type,id],i)=>'<a data-type="'+type+'" class="entry" href="'+docs+'concepts/runtimes/#'+id+'"><span class="index">'+String(i+1).padStart(2,'0')+'</span><div><strong>'+name+'</strong><small>'+desc+'</small></div><span class="environment"><svg aria-hidden="true"><use href="#'+type+'"/></svg>'+type+'</span>'+arrow+'</a>').join('');
$$('.chips button').forEach(btn=>btn.onclick=()=>{
 $$('.chips button').forEach(b=>b.setAttribute('aria-pressed',btn===b));
 $$('.entry').forEach(el=>el.hidden=btn.dataset.filter!=='all'&&el.dataset.type!==btn.dataset.filter)
});
const snippets={maven: version => `<repositories>\n    <repository>\n        <id>cortexj</id>\n        <url>https://okostiukevych.github.io/CortexJ-maven/</url>\n    </repository>\n</repositories>\n\n<dependencyManagement>\n    <dependencies>\n        <dependency>\n            <groupId>io.cortexj</groupId>\n            <artifactId>cortexj-bom</artifactId>\n            <version>${release}</version>\n            <type>pom</type>\n            <scope>import</scope>\n        </dependency>\n    </dependencies>\n</dependencyManagement>\n\n<dependencies>\n    <dependency>\n        <groupId>io.cortexj</groupId>\n        <artifactId>cortexj-starter-java${version}</artifactId>\n    </dependency>\n</dependencies>`,
        java: () => `import io.cortexj.CortexJ;\nimport io.cortexj.model.ModelHandle;\nimport io.cortexj.model.ModelReference;\nimport io.cortexj.inference.GenerationRequest;\nimport io.cortexj.inference.GenerationResponse;\nimport io.cortexj.inference.TextGenerationCapability;\n\npublic class App {\n    public static void main(String[] args) {\n        try (CortexJ cortex = CortexJ.builder().allowRemoteRuntime(false).build();\n             ModelHandle model = cortex.models().load(\n                 ModelReference.of("Qwen/Qwen3-8B-GGUF"))) {\n\n            GenerationResponse response = model\n                .capability(TextGenerationCapability.class)\n                .generate(GenerationRequest.prompt(\n                    "Explain CQRS briefly"));\n\n            System.out.println(response.text());\n        }\n    }\n}`,
        cli: () => `curl -fLO https://okostiukevych.github.io/CortexJ-maven/io/cortexj/cortexj-cli/${release}/cortexj-cli-${release}.jar\njava -jar cortexj-cli-${release}.jar doctor\n\n# Inspect the plan before running a model\njava -jar cortexj-cli-${release}.jar plan Qwen/Qwen3-8B-GGUF --runtime llamacpp\n\n# Run generation (requires llama-server)\njava -jar cortexj-cli-${release}.jar run Qwen/Qwen3-8B-GGUF --runtime llamacpp --prompt "Explain CQRS"\n\n# Discover installed runtime providers\njava -jar cortexj-cli-${release}.jar runtimes`
      };
const guides={
cli:['Terminal','Check your environment and preview a model’s execution plan before downloading the weights.','Explore the CLI','cli'],
maven:['pom.xml','Choose your JVM to get the matching starter, the CortexJ repository and the 1.0.4 BOM. Configure a compatible runtime before running a model.','See installation options','installation'],
java:['App.java','This GGUF example requires llama-server and enough memory for an 8B model. Substitute a smaller compatible model if needed.','Open the Java guide','quickstart']};
let timer;
function render(id){

 const [label,desc,link,path]=guides[id];
 $('#file').textContent=label;$('#intro').textContent=desc;$('#help').firstChild.nodeValue=link+' ';$('#help').href=docs+path+'/';
 $('#javaChoice').hidden=id!=='maven';$('#supported').hidden=id==='maven';
 $$('.tab').forEach(b=>{b.setAttribute('aria-selected',b.id===id);b.tabIndex=b.id===id?0:-1});
 const pre=$('#content');pre.setAttribute('aria-labelledby',id);
 const src=snippets[id]($('select').value.split(' ')[1]);
 const enc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 $('code').innerHTML=src.split('\n').map(l=>l.startsWith('#')?'<span class="dim">'+enc(l)+'</span>':enc(l).replace(/("[^"]*"|&lt;\/?\w+&gt;|\b(?:java|curl|import|try|public|static|class|void|repo)\b)/g,m=>'<span class="'+(m[0]==='"'?'orange':'cyan')+'">'+m+'</span>')).join('\n');
 pre.scrollTop=0;pre.scrollLeft=0;$('#copy span').textContent='Copy';
}
$$('.tab').forEach((b,i)=>{b.onclick=()=>render(b.id);b.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();let c=$$('.tab')[(i+(e.key==='ArrowLeft'?2:1))%3];c.focus();render(c.id)}}});
$('select').onchange=()=>render('maven');render('cli');
$('#copy').onclick=async()=>{
 const text=$('code').textContent;
 let ok=false;
 try{await navigator.clipboard.writeText(text);ok=true}catch{
 let r=document.createRange();r.selectNodeContents($('code'));const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
 try{ok=document.execCommand('copy')}catch{}
 if(ok)sel.removeAllRanges()
 }
 $('#copy span').textContent=ok?'Copied':'Selected';clearTimeout(timer);timer=setTimeout(()=>$('#copy span').textContent='Copy',2100)
}

$('.line-wrap').onclick = event => {
  const wrapped = $('#content').classList.toggle('wrapped');
  event.currentTarget.setAttribute('aria-pressed', wrapped);
};
