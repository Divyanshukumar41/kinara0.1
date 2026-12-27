import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Clock3, Download, FileText, Maximize2, Palette, Paperclip, Printer, Save, Trash2, X } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../api/client';
import NoteEditor from '../components/NoteEditor';
import { getErrorMessage, stripHtml, formatDate } from '../utils/format';
const colors=[['cream','#fbf4e5'],['yellow','#fff5ce'],['green','#e5efdf'],['blue','#e2eef3'],['lavender','#eee8f7'],['pink','#f7e7e8'],['peach','#f8e8dc'],['mint','#e0eee8'],['grey','#eceeeb']];
export default function NoteEditorPage(){const {id}=useParams();const navigate=useNavigate();const editorRef=useRef(null);const latest=useRef(null);const dirty=useRef(false);const timer=useRef(null);const inFlight=useRef(false);const pendingSave=useRef(null);const revision=useRef(0);const noteIdRef=useRef(id||null);const loadedId=useRef(null);const [noteId,setNoteId]=useState(id||null);const [title,setTitle]=useState('');const [content,setContent]=useState('');const [color,setColor]=useState('cream');const [category,setCategory]=useState('Personal');const [attachments,setAttachments]=useState([]);const [uploading,setUploading]=useState(false);const [status,setStatus]=useState('');const [loading,setLoading]=useState(Boolean(id));const [fullScreen,setFullScreen]=useState(false);const [initialised,setInitialised]=useState(!id);
 useEffect(()=>{if(!id||loadedId.current===id)return;loadedId.current=id;let active=true;api.get(`/notes/${id}`).then(({data})=>{if(!active)return;setTitle(data.note.title||'');setContent(data.note.content||'');setColor(data.note.color||'cream');setCategory(data.note.category||'Personal');setAttachments(data.note.attachments||[]);setNoteId(data.note._id);noteIdRef.current=data.note._id;setInitialised(true);}).catch(e=>{toast.error(getErrorMessage(e,'Could not open this note.'));navigate('/app/notes',{replace:true});}).finally(()=>active&&setLoading(false));return()=>{active=false;};},[id,navigate]);
 latest.current={title,content,color,category};
 const saveNote=useCallback(async(force=false)=>{
  if(!dirty.current&&!force)return true;
  if(inFlight.current){await pendingSave.current;if(dirty.current)return saveNote(true);return true;}
  clearTimeout(timer.current);
  const payload={...latest.current};
  if(!payload.title.trim()&&!stripHtml(payload.content).trim()&&!noteIdRef.current){setStatus('');return true;}
  const savedRevision=revision.current;
  inFlight.current=true;setStatus('saving');
  const operation=(async()=>{
   try{
    let response;
    if(noteIdRef.current)response=await api.put(`/notes/${noteIdRef.current}`,payload);
    else response=await api.post('/notes',payload);
    const saved=response.data.note;setAttachments(saved.attachments||[]);
    if(!noteIdRef.current){noteIdRef.current=saved._id;loadedId.current=saved._id;setNoteId(saved._id);navigate(`/app/notes/${saved._id}/edit`,{replace:true});}
    if(revision.current===savedRevision){dirty.current=false;setStatus('saved');return true;}
    dirty.current=true;setStatus('unsaved');return false;
   }catch(error){setStatus('failed');toast.error(getErrorMessage(error,'Could not save your note. Your text is still here.'));return false;}
   finally{
    inFlight.current=false;
    if(dirty.current&&revision.current!==savedRevision){clearTimeout(timer.current);timer.current=setTimeout(()=>saveNote(),350);}
   }
  })();
  pendingSave.current=operation;
  return operation;
 },[navigate]);
 useEffect(()=>{if(!initialised||loading||!dirty.current)return;setStatus('unsaved');clearTimeout(timer.current);timer.current=setTimeout(()=>saveNote(),900);return()=>clearTimeout(timer.current);},[title,content,color,category,initialised,loading,saveNote]);
 useEffect(()=>{const warn=(event)=>{if(dirty.current){event.preventDefault();event.returnValue='';}};window.addEventListener('beforeunload',warn);return()=>{window.removeEventListener('beforeunload',warn);clearTimeout(timer.current);};},[]);
 const uploadAttachment=async(file)=>{
  if(!file)return;
  if(file.size>10*1024*1024){toast.error('The maximum attachment size is 10 MB.');return;}
  if(dirty.current)await saveNote(true);
  if(!noteIdRef.current){toast.error('Write and save a little content before attaching a file.');return;}
  const formData=new FormData();formData.append('file',file);formData.append('targetType','note');formData.append('targetId',noteIdRef.current);
  setUploading(true);
  try{const {data}=await api.post('/uploads',formData,{headers:{'Content-Type':'multipart/form-data'}});setAttachments(items=>[...items,data.attachment]);toast.success('Attachment added.');}
  catch(error){toast.error(getErrorMessage(error,'Could not upload this attachment.'));}
  finally{setUploading(false);}
 };
 const downloadAttachment=async(attachment)=>{
  try{const {data}=await api.get(`/uploads/${attachment.filename}`,{responseType:'blob'});const url=URL.createObjectURL(data);const anchor=document.createElement('a');anchor.href=url;anchor.download=attachment.originalName;document.body.appendChild(anchor);anchor.click();anchor.remove();URL.revokeObjectURL(url);}
  catch(error){toast.error(getErrorMessage(error,'Could not download this attachment.'));}
 };
 const removeAttachment=async(attachment)=>{
  if(!window.confirm(`Remove ${attachment.originalName}?`))return;
  try{await api.delete(`/uploads/${attachment.filename}`);setAttachments(items=>items.filter(item=>item.filename!==attachment.filename));toast.success('Attachment removed.');}
  catch(error){toast.error(getErrorMessage(error));}
 };
 const updateTitle=value=>{setTitle(value);dirty.current=true;revision.current+=1;};const updateContent=value=>{setContent(value);dirty.current=true;revision.current+=1;};
 const wordCount=useMemo(()=>stripHtml(content).trim().split(/\s+/).filter(Boolean).length,[content]);const saveLabel=status==='saving'?'Saving…':status==='saved'?'Saved':status==='failed'?'Save failed':status==='unsaved'?'Unsaved changes':'All changes saved';
 if(loading)return <div className="h-96 animate-pulse rounded-2xl bg-white/50"/>;
 return <div className={fullScreen?'fixed inset-0 z-40 overflow-y-auto bg-paper p-4 sm:p-8':'mx-auto max-w-4xl'}><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><button onClick={async()=>{const saved=dirty.current?await saveNote(true):true;if(saved&&!dirty.current)navigate('/app/notes');}} className="inline-flex items-center gap-2 text-xs font-semibold text-forest-700 hover:underline"><ArrowLeft size={15}/> Back to notes</button><div className="flex items-center gap-3"><span className={`inline-flex items-center gap-1.5 text-[11px] ${status==='failed'?'text-rose-600':'text-ink/45'}`}>{status==='saved'?<Check size={13}/>:status==='saving'?<Clock3 size={13}/>:null}{saveLabel}</span><button onClick={()=>saveNote(true)} className="inline-flex items-center gap-2 rounded-full bg-forest-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-forest-800"><Save size={14}/> Save</button><button onClick={()=>window.print()} className="rounded-full border border-forest-900/10 bg-white/60 p-2 text-ink/55 hover:bg-white" title="Print or save as PDF"><Printer size={16}/></button><button onClick={()=>setFullScreen(!fullScreen)} className="rounded-full border border-forest-900/10 bg-white/60 p-2 text-ink/55 hover:bg-white" title="Toggle focus mode">{fullScreen?<X size={16}/>:<Maximize2 size={16}/>}</button></div></div>
 <div className="rounded-[26px] border border-forest-900/[.07] p-5 shadow-sm sm:p-9" style={{background:colors.find(c=>c[0]===color)?.[1]||'#fbf4e5'}}><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.18em] text-ink/40"><Palette size={14}/> Page colour</div><div className="flex gap-2">{colors.map(([key,value])=><button key={key} onClick={()=>{setColor(key);dirty.current=true;revision.current+=1;}} title={key} className={`h-6 w-6 rounded-full border-2 transition ${color===key?'scale-110 border-forest-700':'border-white shadow-sm'}`} style={{background:value}}/>)}</div></div>
 <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_150px]"><input value={title} onChange={e=>updateTitle(e.target.value)} placeholder="Give this page a title…" maxLength={180} className="w-full border-0 bg-transparent font-display text-3xl font-semibold text-forest-900 outline-none placeholder:text-forest-900/30 sm:text-[38px]"/><input value={category} onChange={e=>{setCategory(e.target.value);dirty.current=true;revision.current+=1;}} maxLength={60} placeholder="Category" className="self-center rounded-lg border border-forest-900/10 bg-white/35 px-3 py-2 text-xs text-ink/60 outline-none focus:border-forest-500"/></div>
 <div className="mb-5 text-[11px] text-ink/40">A page for the things you want to keep.</div><NoteEditor content={content} onChange={updateContent} editorRef={editorRef}/>
 <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-forest-900/10 bg-white/55 px-4 py-2.5 text-xs font-semibold text-forest-800 hover:bg-white"><Paperclip size={14}/>{uploading?'Uploading…':'Attach a file'}<input type="file" className="hidden" disabled={uploading} accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={e=>{uploadAttachment(e.target.files?.[0]);e.target.value='';}}/></label><span className="text-[10px] text-ink/40">Images, PDF, DOCX or TXT · up to 10 MB</span></div>
 {attachments.length>0&&<div className="mt-3 space-y-2">{attachments.map(item=><div key={item.filename} className="flex items-center justify-between gap-3 rounded-xl border border-forest-900/10 bg-white/45 px-3 py-2"><div className="flex min-w-0 items-center gap-2 text-xs text-ink/65"><FileText size={15} className="shrink-0 text-forest-700"/><span className="truncate">{item.originalName}</span><span className="shrink-0 text-[10px] text-ink/35">{Math.max(1,Math.round(item.size/1024))} KB</span></div><div className="flex shrink-0 gap-1"><button onClick={()=>downloadAttachment(item)} className="rounded-lg p-2 text-forest-700 hover:bg-forest-50" title="Download"><Download size={14}/></button><button onClick={()=>removeAttachment(item)} className="rounded-lg p-2 text-ink/35 hover:bg-rose-50 hover:text-rose-600" title="Remove"><Trash2 size={14}/></button></div></div>)}</div>}
 <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-forest-900/10 pt-4 text-[10px] text-ink/40"><span>{wordCount} words · {Math.max(1,Math.ceil(wordCount/200))} min read</span><span>{noteId?'Last edited '+formatDate(new Date(),'MMM d, yyyy · h:mm a'):'New page'}</span></div></div></div>;
}
