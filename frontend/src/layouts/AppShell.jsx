import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, BookHeart, CalendarDays, CheckSquare, ChevronLeft, ChevronRight, Heart, Home, Leaf, Menu, Pin, Settings, Trash2, Archive, Plus, Search, LogOut, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatDate } from '../utils/format';

const links=[
 {label:'My space',to:'/app',icon:Home,end:true},
 {label:'All notes',to:'/app/notes',icon:BookOpen},
 {label:'My journal',to:'/app/journal',icon:BookHeart},
 {label:'Daily plans',to:'/app/plans',icon:CheckSquare},
 {label:'Calendar',to:'/app/calendar',icon:CalendarDays},
];
const collections=[
 {label:'Favorites',to:'/app/notes?view=favorites',icon:Heart},
 {label:'Pinned notes',to:'/app/notes?view=pinned',icon:Pin},
 {label:'Archived',to:'/app/notes?view=archived',icon:Archive},
 {label:'Recently deleted',to:'/app/notes?view=trash',icon:Trash2},
];
export default function AppShell(){
 const [mobileOpen,setMobileOpen]=useState(false);const {user,signOut}=useAuth();const navigate=useNavigate();const location=useLocation();
 const close=()=>setMobileOpen(false);
 const sidebar=<div className="flex h-full flex-col px-4 py-5">
  <button onClick={()=>{navigate('/app');close();}} className="mb-9 flex items-center gap-3 px-2 text-left"><div className="grid h-10 w-10 place-items-center rounded-2xl bg-forest-700 text-white shadow-sm"><Leaf size={21}/></div><div><div className="font-display text-[24px] font-semibold leading-none text-forest-800">kinara</div><div className="mt-1 text-[9px] uppercase tracking-[.22em] text-ink/40">a place to remember</div></div></button>
  <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-ink/35">Your notebook</div>
  <nav className="space-y-1">{links.map(({label,to,icon:Icon,end})=><NavLink key={label} to={to} end={end} onClick={close} className={({isActive})=>`sidebar-link ${isActive?'sidebar-link-active':''}`}><Icon size={17}/>{label}</NavLink>)}</nav>
  <div className="mb-3 mt-8 px-3 text-[10px] font-bold uppercase tracking-[.2em] text-ink/35">Collections</div>
  <nav className="space-y-1">{collections.map(({label,to,icon:Icon})=><NavLink key={label} to={to} onClick={close} className={({isActive})=>`sidebar-link ${isActive?'sidebar-link-active':''}`}><Icon size={17}/>{label}</NavLink>)}</nav>
  <div className="mt-auto rounded-2xl bg-[#e7ede3] p-4"><div className="mb-2 text-forest-700"><Leaf size={18}/></div><p className="font-display text-[16px] leading-snug text-forest-800">“Your life is a story. Give it a place to live.”</p><p className="mt-2 text-[10px] text-forest-700/60">A little space, just for you.</p></div>
  <div className="mt-4 flex items-center justify-between rounded-xl px-2 py-2"><button onClick={()=>navigate('/app/settings')} className="flex min-w-0 items-center gap-2 text-left"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#dce7d8] font-semibold text-forest-800">{user?.fullName?.[0]?.toUpperCase()||'K'}</div><div className="min-w-0"><p className="truncate text-xs font-semibold text-ink">{user?.fullName}</p><p className="text-[10px] text-ink/45">Personal space</p></div></button><button onClick={()=>signOut()} className="rounded-lg p-2 text-ink/40 hover:bg-white hover:text-ink" title="Sign out"><LogOut size={16}/></button></div>
 </div>;
 return <div className="min-h-screen bg-paper text-ink"><aside className="fixed inset-y-0 left-0 z-30 hidden w-[258px] border-r border-forest-900/[.07] bg-[#faf9f3] lg:block">{sidebar}</aside>
  {mobileOpen&&<div className="fixed inset-0 z-50 lg:hidden"><button className="absolute inset-0 bg-ink/35" onClick={close} aria-label="Close menu"/><aside className="absolute inset-y-0 left-0 w-[280px] bg-[#faf9f3] shadow-2xl">{sidebar}</aside></div>}
  <div className="min-h-screen lg:pl-[258px]"><header className="sticky top-0 z-20 border-b border-forest-900/[.06] bg-paper/90 backdrop-blur-xl"><div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between px-4 sm:px-7 lg:px-10"><div className="flex items-center gap-3"><button className="rounded-xl p-2 hover:bg-white lg:hidden" onClick={()=>setMobileOpen(true)}><Menu size={20}/></button><div><p className="font-display text-lg text-forest-800">A quiet place to gather your thoughts</p><p className="text-[10px] text-ink/40">{formatDate(new Date(),'EEEE, MMMM d, yyyy')}</p></div></div><div className="flex items-center gap-2"><button onClick={()=>navigate('/app/notes/new')} className="flex items-center gap-2 rounded-full bg-forest-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-forest-800"><Plus size={15}/><span className="hidden sm:inline">New note</span></button><button onClick={()=>navigate('/app/settings')} className="grid h-9 w-9 place-items-center rounded-full bg-[#e5ebdf] text-xs font-bold text-forest-800">{user?.fullName?.[0]?.toUpperCase()||'K'}</button></div></div></header>
   <main className="mx-auto max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10"><Outlet/></main>
  </div></div>;
}
