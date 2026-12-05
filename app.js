
/* ---------- modals ---------- */
function modal(items){
  var m=h("div",{class:"modal",onclick:function(e){if(e.target===m)m.remove()}},h("div",{},items));
  document.body.appendChild(m);return m;
}
function askText(title,val,cb){
  var i=h("input",{type:"text",value:val||""});
  var m=modal([h("h3",{},title),i,h("div",{class:"row",style:"margin-top:12px"},
    h("button",{class:"btn",onclick:function(){var v=i.value.trim();if(!v)return;m.remove();cb(v)}},"حفظ"),
    h("button",{class:"btn s",onclick:function(){m.remove()}},"إلغاء"))]);
  setTimeout(function(){i.focus()},50);
}

/* ---------- router ---------- */
var view={name:"home"};
var LECS={};
async function refreshLecs(){LECS=await dbAll("texts")}
function go(v){view=v;render();window.scrollTo(0,0)}
function goHome(){go({name:"home"})}
function goSubj(sid){go({name:"subj",sid:sid})}
function goLec(lid){go({name:"lec",lid:lid})}
function goBackup(){go({name:"backup"})}
function render(){
  if(view.name==="home")vHome();
  else if(view.name==="subj")vSubj(view.sid);
  else if(view.name==="lec")vLec(view.lid);
  else if(view.name==="backup")vBackup();
}
function setDock(html){document.querySelectorAll(".dockbg").forEach(function(d){d.remove()});if(html)document.body.insertAdjacentHTML("beforeend",'<div class="dockbg">'+html+'</div>')}
function numOf(name){
  var t=String(name).replace(/[٠-٩]/g,function(c){return String("٠١٢٣٤٥٦٧٨٩".indexOf(c))});
  var m=t.match(/\d+/);return m?parseInt(m[0],10):null;
}
function lecOf(sid){
  return Object.keys(LECS).map(function(k){return LECS[k]}).filter(function(l){return l.sid===sid}).sort(function(a,b){
    var na=numOf(a.name),nb=numOf(b.name);
    if(na!=null&&nb!=null&&na!==nb)return na-nb;
    if(na!=null)return -1;
    if(nb!=null)return 1;
    return (a.added||0)-(b.added||0);
  });
}
function lecTitleOf(l){return String(l.name).replace(/\.(pdf|txt|md|docx|pptx)$/i,"")}
function lecStatus(l){
  var parts=[];
  if(S.done[l.id])parts.push("قريتها ✓");
  var hist=S.recall.filter(function(r){return r.lid===l.id});
  if(hist.length){var best=hist.reduce(function(m,r){return Math.max(m,Math.round(r.sc/r.tot*100))},0);parts.push("Recall "+best+"%")}
  var w=Object.keys(S.wrong[l.id]||{}).length;
  if(w)parts.push(w+" غلطات");
  return parts.length?parts.join(" · "):"لسّه";
}

/* ---------- headers ---------- */
function hdrHome(){
  hdr.innerHTML='<div class="hrow"><h1>ذاكرها 📚</h1><span><button class="tourbtn" onclick="pomoOpen()">🍅</button><button class="tourbtn" onclick="goBackup()">💾 نسخة احتياطية</button></span></div><p>موادك ومحاضراتك · كل حاجة على جهازك</p>';
}
function hdrSubj(s){
  hdr.innerHTML='<button class="back" onclick="goHome()">→ المواد</button><div class="hrow"><h1>'+esc(s.name)+'</h1><span><button class="tourbtn" onclick="pomoOpen()">🍅</button><button class="tourbtn" onclick="subjMenu(\''+s.id+'\')">⋯</button></span></div><p>'+lecOf(s.id).length+' محاضرات</p>';
}
function hdrLec(s,l){
  hdr.innerHTML='<button class="back" onclick="goSubj(\''+s.id+'\')">→ '+esc(s.name.length>16?s.name.slice(0,16)+"…":s.name)+'</button><div class="hrow"><h1>'+esc(s.name)+'</h1><span><button class="tourbtn" onclick="pomoOpen()">🍅</button></span></div><p>'+esc(lecTitleOf(l))+'</p>';
}

/* ---------- home ---------- */
function vHome(){
  hdrHome();app.innerHTML="";
  if(!S.subjects.length){
    app.appendChild(h("div",{class:"card",style:"text-align:center;padding:38px 20px"},
      h("div",{style:"font-size:48px"},"🪹"),
      h("h2",{style:"margin:10px 0 6px;font-size:20px"},"لسّه مفيش مواد"),
      h("button",{class:"btn",style:"margin-top:14px",onclick:addSubject},"➕ إضافة مادة")));
  }else{
    S.subjects.forEach(function(s){
      var ls=lecOf(s.id),dn=ls.filter(function(l){return S.done[l.id]}).length;
      var pct=ls.length?Math.round(dn/ls.length*100):0;
      app.appendChild(h("button",{class:"card subj",onclick:function(){goSubj(s.id)}},
        h("h2",{},s.name),
        h("div",{class:"lec"},ls.length?ls.length+" محاضرات":"فاضية لسّه"),
        h("div",{class:"bar"},h("div",{style:"width:"+pct+"%"})),
        h("div",{class:"pct"},ls.length?("قريت "+dn+" من "+ls.length):"")));
    });
    app.appendChild(h("button",{class:"card subj",style:"text-align:center",onclick:addSubject},h("h2",{},"➕ إضافة مادة")));
  }
  setDock('<button class="fabbtn" onclick="addSubject()"><span>➕</span><small>إضافة مادة</small></button>');
}

/* ---------- subject ---------- */
function vSubj(sid){
  var s=subj(sid);if(!s){goHome();return}
  hdrSubj(s);app.innerHTML="";
  var ls=lecOf(sid);
  if(!ls.length){
    app.appendChild(h("div",{class:"card",style:"text-align:center;padding:30px"},
      h("div",{style:"font-size:42px"},"📭"),
      h("h3",{},"مفيش محاضرات لسّه"),
      h("button",{class:"btn",style:"margin-top:10px",onclick:function(){pickFiles(sid)}},"📤 ارفع أول محاضرة")));
  }
  ls.forEach(function(l){
    app.appendChild(h("button",{class:"card subj",onclick:function(){goLec(l.id)}},
      h("h2",{style:"font-size:16px"},lecTitleOf(l)),
      h("div",{class:"lec"},lecStatus(l))));
  });
  setDock('<button class="fabbtn" onclick="pickFiles(\''+sid+'\')"><span>📤</span><small>ارفع محاضرة</small></button>');
}
function subjMenu(sid){
  var s=subj(sid);if(!s)return;
  var m=modal([h("h3",{},s.name),
    h("button",{class:"opt",onclick:function(){m.remove();askText("اسم المادة",s.name,function(v){s.name=v;save();vSubj(sid)})}},"✏️ تغيير الاسم"),
    h("button",{class:"opt",style:"border-color:var(--bad);color:var(--bad)",onclick:function(){m.remove();delSubject(s)}},"🗑️ حذف المادة")]);
}
function delSubject(s){
  if(!confirm("تمسح المادة «"+s.name+"» وكل محاضراتها؟"))return;
  var ls=lecOf(s.id);
  (async function(){
    for(var i=0;i<ls.length;i++){await dbDel("texts",ls[i].id);await dbDel("files",ls[i].id);delete S.notes[ls[i].id];delete S.done[ls[i].id];delete S.wrong[ls[i].id]}
    S.recall=S.recall.filter(function(r){return ls.every(function(l){return l.id!==r.lid})});
    S.subjects=S.subjects.filter(function(x){return x.id!==s.id});
    save();await refreshLecs();goHome();toast("اتمسحت المادة");
  })();
}
function addSubject(){
  askText("اسم المادة","",function(name){
    var s={id:uid(),name:name,color:COLORS[S.subjects.length%COLORS.length],created:Date.now()};
    S.subjects.push(s);save();goSubj(s.id);
    setTimeout(function(){pickFiles(s.id)},250);
  });
}
function pickFiles(sid){
  var inp=h("input",{type:"file",accept:".pdf,.txt,.md,.docx,.pptx",multiple:true,style:"display:none"});
  document.body.appendChild(inp);
  inp.onchange=async function(){
    var fl=Array.prototype.slice.call(inp.files||[]);inp.remove();if(!fl.length)return;
    await addFiles(sid,fl);
  };
  inp.click();
}
async function addFiles(sid,files){
  var added=0,failed=[];
  for(var i=0;i<files.length;i++){
    var f=files[i];
    try{
      showProg("قراءة "+f.name+"…");
      var r=await parseFile(f);
      var text=r.units.join("\n\n").trim();
      if(!text)throw new Error("مفيش نص اتقري من الملف");
      var id=uid();
      await dbPut("texts",id,{id:id,sid:sid,name:f.name,text:text,added:Date.now()});
      await dbPut("files",id,{id:id,sid:sid,name:f.name,type:f.type||"",size:f.size,blob:f});
      added++;
    }catch(e){failed.push(f.name+": "+e.message)}
  }
  hideProg();await refreshLecs();
  if(added)toast(added===1?"اتضافت المحاضرة":"اتضافت "+added+" محاضرات");
  if(failed.length)alert("ملفات ما اتقريتش:\n"+failed.join("\n"));
  render();
}

/* ---------- lecture ---------- */
var tab="learn";
function vLec(lid){
  var l=LECS[lid];if(!l){goHome();return}
  var s=subj(l.sid);if(!s){goHome();return}
  hdrLec(s,l);app.innerHTML="";setDock(null);
  var tabs=[["learn","Learn"],["notes","Notes"],["recall","Recall"],["mistake","Mistake"],["prog","Progress"]];
  var tb=h("div",{class:"tabs"});
  tabs.forEach(function(t){tb.appendChild(h("button",{class:tab===t[0]?"on":"",onclick:function(){tab=t[0];vLec(lid)}},t[1]))});
  app.appendChild(tb);
  var box=h("div");app.appendChild(box);
  if(tab==="learn")tabLearn(box,l);
  else if(tab==="notes")tabNotes(box,l);
  else if(tab==="recall")tabRecall(box,l);
  else if(tab==="mistake")tabMistake(box,l);
  else tabProg(box,l,s);
}
function tabLearn(box,l){
  var paras=String(l.text).split(/\n{1,}/).map(function(p){return p.trim()}).filter(Boolean);
  if(!paras.length){box.appendChild(h("div",{class:"card mut"},"مفيش نص في المحاضرة دي."));return}
  var chunk=[];
  paras.forEach(function(p,i){
    chunk.push(p);
    if(chunk.length===5||i===paras.length-1){
      box.appendChild(h("div",{class:"card sec"},chunk.map(function(p){return h("p",{dir:"auto"},p)})));
      chunk=[];
    }
  });
  var done=!!S.done[l.id];
  box.appendChild(h("button",{class:"btn"+(done?" s":""),style:"margin-top:4px",onclick:function(){if(S.done[l.id])delete S.done[l.id];else S.done[l.id]=1;save();vLec(l.id)}},done?"✓ قريتها":"✓ علّمها كمقروءة"));
}
function tabNotes(box,l){
  var ta=h("textarea",{class:"notes",placeholder:"اكتب نوتس المحاضرة هنا…"});
  ta.value=S.notes[l.id]||"";
  var tm;
  ta.oninput=function(){clearTimeout(tm);var v=ta.value;tm=setTimeout(function(){S.notes[l.id]=v;save()},400)};
  box.appendChild(h("div",{class:"card"},ta));
}
function tabRecall(box,l){
  runQuiz(box,makeMcq(l.text,8),l);
}
function runQuiz(box,qs,l){
  if(!qs.length){box.appendChild(h("div",{class:"card mut",style:"text-align:center"},"النص مش كفاية لأسئلة اختيار من متعدد — جرب محاضرة فيها تفاصيل أكتر."));return}
  var i=0,score=0;
  function draw(){
    box.innerHTML="";
    if(i>=qs.length){
      var pct=Math.round(score/qs.length*100);
      S.recall.push({d:today(),lid:l.id,sc:score,tot:qs.length});save();
      box.appendChild(h("div",{class:"card",style:"text-align:center"},
        h("div",{style:"font-size:42px"},pct>=70?"🎉":"💪"),
        h("h3",{},score+" من "+qs.length+" ("+pct+"%)"),
        h("button",{class:"btn",onclick:function(){tabRecall(box,l)}},"اختبار جديد")));
      return;
    }
    var q=qs[i],answered=false;
    box.appendChild(h("div",{class:"mut",style:"margin-bottom:6px"},"سؤال "+(i+1)+" من "+qs.length));
    var card=h("div",{class:"card"},h("div",{class:"q",dir:"auto"},q.q));box.appendChild(card);
    var fb=h("div",{style:"margin-top:10px"});
    function doneFn(ok,picked){
      if(answered)return;answered=true;
      if(ok)score++;
      else{S.wrong[l.id]=S.wrong[l.id]||{};S.wrong[l.id][q.q]={q:q.q,a:q.a,picked:picked||""};save()}
      fb.appendChild(h("div",{class:ok?"info":"warn"},ok?"صح 👏":"الإجابة الصح: "+q.a));
      fb.appendChild(h("button",{class:"btn",onclick:function(){i++;draw()}},i+1>=qs.length?"النتيجة":"التالي"));
    }
    q.o.forEach(function(o){
      var b=h("button",{class:"opt",onclick:function(){
        if(answered)return;
        var ok=normAr(o)===normAr(q.a);
        b.className="opt "+(ok?"good":"bad");
        Array.prototype.forEach.call(card.querySelectorAll(".opt"),function(x){if(normAr(x.textContent)===normAr(q.a))x.className="opt good"});
        doneFn(ok,o);
      }},o);
      card.appendChild(b);
    });
  }
  draw();
}
function tabMistake(box,l){
  var w=S.wrong[l.id]||{},ks=Object.keys(w);
  if(!ks.length){
    box.appendChild(h("div",{class:"card",style:"text-align:center"},h("div",{style:"font-size:42px"},"🎉"),h("h3",{},"مفيش غلطات")));return;
  }
  ks.forEach(function(k){
    var x=w[k];
    box.appendChild(h("div",{class:"card"},
      h("div",{class:"q",dir:"auto"},x.q),
      h("div",{class:"info"},"الإجابة الصح: "+x.a),
      x.picked?h("div",{class:"warn"},"إجابتك كانت: "+x.picked):null));
  });
  box.appendChild(h("button",{class:"btn s",onclick:function(){S.wrong[l.id]={};save();vLec(l.id)}},"امسح الغلطات"));
}
function tabProg(box,l,s){
  var hist=S.recall.filter(function(r){return r.lid===l.id});
  var best=hist.reduce(function(m,r){return Math.max(m,Math.round(r.sc/r.tot*100))},0);
  var w=Object.keys(S.wrong[l.id]||{}).length;
  box.appendChild(h("div",{class:"card"},
    h("h3",{style:"margin-top:0"},"التقدم"),
    h("p",{class:"mut"},"القراءة: "+(S.done[l.id]?"تمت ✓":"لسّه")),
    h("p",{class:"mut"},"Recall: "+(hist.length?("أحسن نتيجة "+best+"% في "+hist.length+" محاولات"):"لسّه مفيش محاولات")),
    h("p",{class:"mut"},"غلطات محفوظة: "+w)));
  box.appendChild(h("button",{class:"btn s",style:"margin-left:8px",onclick:function(){
    if(!confirm("تمسح تقدم المحاضرة دي؟"))return;
    delete S.done[l.id];delete S.wrong[l.id];
    S.recall=S.recall.filter(function(r){return r.lid!==l.id});
    save();vLec(l.id);
  }},"إعادة ضبط التقدم"));
  box.appendChild(h("button",{class:"btn s d",onclick:function(){
    if(!confirm("تمسح المحاضرة «"+lecTitleOf(l)+"» نهائي؟"))return;
    (async function(){
      await dbDel("texts",l.id);await dbDel("files",l.id);
      delete S.notes[l.id];delete S.done[l.id];delete S.wrong[l.id];
      S.recall=S.recall.filter(function(r){return r.lid!==l.id});
      save();await refreshLecs();goSubj(s.id);toast("اتمسحت المحاضرة");
    })();
  }},"🗑️ حذف المحاضرة"));
}

/* ---------- backup view ---------- */
function vBackup(){
  hdr.innerHTML='<button class="back" onclick="goHome()">→ رجوع</button><div class="hrow"><h1>💾 نسخة احتياطية</h1></div>';
  app.innerHTML="";setDock(null);
  app.appendChild(h("div",{class:"card"},
    h("h3",{style:"margin-top:0"},"احفظ نسخة على جهازك"),
    h("div",{class:"mut",style:"margin-bottom:10px"},"كل حاجة في التطبيق — المواد والمحاضرات والملفات والنوتس والتقدم — بتتخزن على جهازك بس."),
    h("button",{class:"btn",onclick:function(){exportAll()}},"💾 حفظ نسخة احتياطية (ملف ZIP)")));
  app.appendChild(h("div",{class:"card"},
    h("h3",{style:"margin-top:0"},"استرجاع نسخة"),
    h("div",{class:"mut",style:"margin-bottom:10px"},"اختار ملف النسخة (.zip) اللي حفظته قبل كده. الاسترجاع بيمسح البيانات الحالية في الجهاز ده ويحط محتوى النسخة. ولو الملف طلع بايظ أو ناقص، بياناتك الحالية بتفضل سليمة زي ما هي."),
    h("button",{class:"btn s",onclick:function(){importAll()}},"📥 استرجاع من ملف")));
}
