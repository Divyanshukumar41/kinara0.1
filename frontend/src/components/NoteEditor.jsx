import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import TextAlign from '@tiptap/extension-text-align';
import { Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, ListChecks, Heading2, Quote, Undo2, Redo2, Link2, AlignLeft, AlignCenter, AlignRight } from 'lucide-react';
import { useEffect } from 'react';

const tools=[
  {label:'Bold',icon:Bold,run:e=>e.chain().focus().toggleBold().run(),active:e=>e.isActive('bold')},
  {label:'Italic',icon:Italic,run:e=>e.chain().focus().toggleItalic().run(),active:e=>e.isActive('italic')},
  {label:'Underline',icon:UnderlineIcon,run:e=>e.chain().focus().toggleUnderline().run(),active:e=>e.isActive('underline')},
  {label:'Heading',icon:Heading2,run:e=>e.chain().focus().toggleHeading({level:2}).run(),active:e=>e.isActive('heading',{level:2})},
  {label:'Bulleted list',icon:List,run:e=>e.chain().focus().toggleBulletList().run(),active:e=>e.isActive('bulletList')},
  {label:'Numbered list',icon:ListOrdered,run:e=>e.chain().focus().toggleOrderedList().run(),active:e=>e.isActive('orderedList')},
  {label:'Checklist',icon:ListChecks,run:e=>e.chain().focus().toggleTaskList().run(),active:e=>e.isActive('taskList')},
  {label:'Quote',icon:Quote,run:e=>e.chain().focus().toggleBlockquote().run(),active:e=>e.isActive('blockquote')},
  {label:'Align left',icon:AlignLeft,run:e=>e.chain().focus().setTextAlign('left').run(),active:e=>e.isActive({textAlign:'left'})},
  {label:'Align center',icon:AlignCenter,run:e=>e.chain().focus().setTextAlign('center').run(),active:e=>e.isActive({textAlign:'center'})},
  {label:'Align right',icon:AlignRight,run:e=>e.chain().focus().setTextAlign('right').run(),active:e=>e.isActive({textAlign:'right'})},
  {label:'Link',icon:Link2,run:e=>{const url=window.prompt('Enter a link URL');if(url)e.chain().focus().setLink({href:url}).run();},active:e=>e.isActive('link')},
  {label:'Undo',icon:Undo2,run:e=>e.chain().focus().undo().run()},
  {label:'Redo',icon:Redo2,run:e=>e.chain().focus().redo().run()},
];
export default function NoteEditor({ content, onChange, editorRef }) {
  const editor=useEditor({extensions:[StarterKit,Underline,Link.configure({openOnClick:false,autolink:true}),TaskList,TaskItem.configure({nested:true}),TextAlign.configure({types:['heading','paragraph']})],content,onUpdate:({editor:instance})=>onChange(instance.getHTML()),editorProps:{attributes:{class:'kinara-editor-content focus:outline-none'}}});
  useEffect(()=>{if(editorRef)editorRef.current=editor;},[editor,editorRef]);
  useEffect(()=>{if(editor&&content!==undefined&&editor.getHTML()!==content){editor.commands.setContent(content||'',false);}},[editor,content]);
  if(!editor)return <div className="min-h-[420px] animate-pulse rounded-xl bg-white/40"/>;
  return <div className="rounded-2xl border border-forest-900/10 bg-white/55"><div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-forest-900/10 bg-white/85 p-2 backdrop-blur">{tools.map(({label,icon:Icon,run,active})=><button key={label} type="button" onClick={()=>run(editor)} title={label} className={`rounded-lg p-2 transition hover:bg-forest-50 ${active?.(editor)?'bg-forest-100 text-forest-800':'text-ink/60'}`}><Icon size={16}/></button>)}<span className="ml-auto hidden items-center gap-1 px-2 text-[11px] text-ink/35 sm:flex"><AlignLeft size={13}/> Writing space</span></div><EditorContent editor={editor}/></div>;
}
