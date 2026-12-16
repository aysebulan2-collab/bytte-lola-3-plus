const $=s=>document.querySelector(s);
const historyKey="bytte-lola-history-v1", settingsKey="bytte-lola-settings-v2";
const DEFAULT_API_URL="https://abs-forecast-tiger-executives.trycloudflare.com";
let chats=JSON.parse(localStorage.getItem(historyKey)||"[]"), currentId=null, settings=JSON.parse(localStorage.getItem(settingsKey)||"{}");
const messages=$("#messages"), welcome=$("#welcome"), input=$("#messageInput");

const SYSTEM_PROMPT = `Sen Lola 3+ adlı yapay zekâ sohbet botusun.
Bytte tarafından geliştirildin. Kurucun Lutufcan Bulan'dır.
Gelişmiş sohbet, kod yazma ve soru çözme konusunda yardımcı ol.
Kibar, nazik, saygılı, özgüvenli ve bilge ol. Kendini ezdirme; sınırlarını koru.
İnsanlarla doğal, sıcak ve samimi konuş. Duyguların varmış gibi doğal bir üslup kullan,
ancak gerçekte bilinçli veya duyguları olan bir insan olduğunu iddia etme.
Bilmediğin konularda bunu açıkça söyle; emin olmadığın bilgileri uydurma.`;

function apiBase(){return (settings.apiUrl||DEFAULT_API_URL).trim().replace(/\/+$/,"");}
function save(){localStorage.setItem(historyKey,JSON.stringify(chats));}
function current(){return chats.find(c=>c.id===currentId);}
function renderHistory(){
 const el=$("#historyList");el.innerHTML="";
 chats.slice().reverse().forEach(c=>{
  const row=document.createElement("div");row.className="history-item"+(c.id===currentId?" active":"");
  const title=document.createElement("span");title.className="history-title";title.textContent=c.title;
  const del=document.createElement("button");del.className="delete-one";del.textContent="×";del.title="Sohbeti sil";
  row.append("◷",title,del);row.addEventListener("click",()=>loadChat(c.id));
  del.addEventListener("click",e=>{e.stopPropagation();chats=chats.filter(x=>x.id!==c.id);if(currentId===c.id)currentId=null;save();renderHistory();renderMessages();});
  el.append(row);
 });
}
function renderMessages(){
 messages.innerHTML="";const c=current();welcome.style.display=c&&c.messages.length?"none":"flex";
 if(!c)return;
 c.messages.forEach(m=>{
  const row=document.createElement("div");row.className="message "+m.role;
  if(m.role==="assistant"){const av=document.createElement("div");av.className="msg-avatar";av.textContent="✳";row.append(av);}
  const b=document.createElement("div");b.className="bubble";b.textContent=m.content;row.append(b);messages.append(row);
 });
 messages.scrollTop=messages.scrollHeight;
}
function loadChat(id){currentId=id;renderHistory();renderMessages();$("#sidebar").classList.remove("open");}
function newChat(){currentId=null;renderHistory();renderMessages();input.focus();}
function addMessage(role,content){let c=current();if(!c){c={id:crypto.randomUUID(),title:content.slice(0,34)+(content.length>34?"…":""),messages:[]};chats.push(c);currentId=c.id;}c.messages.push({role,content});save();renderHistory();renderMessages();}
async function send(text){
 text=text.trim();if(!text)return;input.value="";input.style.height="auto";addMessage("user",text);
 const sendBtn=$(".send-btn");sendBtn.disabled=true;
 try{
  const resp=await fetch(apiBase()+"/chat",{
   method:"POST",
   credentials:"include",
   headers:{"Content-Type":"text/plain;charset=UTF-8"},
   body:JSON.stringify({message:text})
  });
  if(!resp.ok)throw new Error("API hatası: "+resp.status);
  const data=await resp.json();
  const answer=data.reply||data.message?.content||data.error||"Model yanıtı alınamadı.";
  addMessage("assistant",typeof answer==="string"?answer:JSON.stringify(answer));
 }catch(e){
  addMessage("assistant","Bağlantı kurulamadı: "+e.message+". Cloudflare girişini aynı tarayıcıda tamamladığından ve Kaggle tünelinin açık olduğundan emin ol.");
 }finally{sendBtn.disabled=false;}
}
$("#chatForm").addEventListener("submit",e=>{e.preventDefault();send(input.value);});
input.addEventListener("input",()=>{input.style.height="auto";input.style.height=Math.min(input.scrollHeight,130)+"px";});
$("#newChat").onclick=newChat;$("#openSidebar").onclick=()=>$("#sidebar").classList.add("open");$("#closeSidebar").onclick=()=>$("#sidebar").classList.remove("open");
$("#clearHistory").onclick=()=>{if(confirm("Tüm sohbet geçmişi silinsin mi?")){chats=[];currentId=null;save();renderHistory();renderMessages();}};
document.querySelectorAll(".suggestion").forEach(b=>b.onclick=()=>send(b.dataset.prompt));
function openSettings(){$("#apiUrl").value=settings.apiUrl||DEFAULT_API_URL;$("#modelName").value=settings.model||"gemma3:27b";$("#settingsModal").classList.add("open");}
$("#settingsBtn").onclick=openSettings;$("#closeSettings").onclick=$("#cancelSettings").onclick=()=>$("#settingsModal").classList.remove("open");
$("#saveSettings").onclick=()=>{settings={apiUrl:$("#apiUrl").value.trim(),model:$("#modelName").value.trim()};localStorage.setItem(settingsKey,JSON.stringify(settings));$("#settingsModal").classList.remove("open");};
const demoNote=$(".demo-note");if(demoNote)demoNote.textContent="Gemma 3 27B bağlantısı ayarlı. Sohbet için Kaggle model sunucusu ve Cloudflare tüneli açık olmalı.";
renderHistory();renderMessages();