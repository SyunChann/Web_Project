'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { ChefHat, CloudSun, Gamepad2, ArrowLeftRight, Bookmark, CalendarDays, ChartNoAxesCombined, ChevronDown, House, Library, Map, MapPinned, Menu, PanelLeftClose, PanelLeftOpen, Plane, PlaneTakeoff, ShoppingBag, Store, Trophy, Utensils, Wine } from 'lucide-react';
import { archiveNavigation, informationNavigation, informationNavigationGroups, siteSection, siteSectionLabel, contentSections } from '@/lib/siteNavigation';
import styles from '@/components/home/Home.module.css';
const icons={ChefHat,CloudSun,Gamepad2,ArrowLeftRight,Bookmark,CalendarDays,ChartNoAxesCombined,House,Library,Map,MapPinned,Plane,PlaneTakeoff,ShoppingBag,Store,Trophy,Utensils,Wine};
export function SiteNavigationLinks() {
  const path=usePathname();const scope=useSearchParams().get('scope') || '';const active=siteSection(path,scope);
  function links(items:readonly {href:string;label:string;icon:keyof typeof icons;key:string}[]) {return items.map(item=>{const Icon=icons[item.icon];
    if (item.key === 'city-walk') return (
      <a key={item.href} href={item.href} title={item.label} aria-label={item.label}>
        <Icon size={17} strokeWidth={1.6} aria-hidden="true" />
        <span className={styles.menuLabel}>{item.label}</span>
      </a>
    );
    return <Link prefetch={false} key={item.href} href={item.href} title={item.label} aria-current={active===item.key?'page':undefined}><Icon size={17} strokeWidth={1.6} aria-hidden="true"/><span className={styles.menuLabel}>{item.label}</span></Link>});}
  return <>
    <nav className={styles.menuLinks} aria-label="홈 메뉴">{links(archiveNavigation.filter(item=>item.key==='home'))}</nav>
    <div className={styles.information}><p>기록</p><nav className={styles.menuLinks} aria-label="기록 메뉴">{links(archiveNavigation.filter(item=>item.key!=='home'))}</nav></div>
    {informationNavigationGroups.map(group=><div key={group.label} className={styles.information}><p>{group.label}</p><nav className={styles.menuLinks} aria-label={group.label+' 메뉴'}>{links(group.items)}</nav></div>)}
  </>;
}
export function SiteBreadcrumb() {const path=usePathname();const scope=useSearchParams().get('scope') || '';return <p className={styles.breadcrumb}><Link href="/">취향 보관소</Link> / {siteSectionLabel(path,scope)}</p>;}
function useMenuDismiss() {
  const ref=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    function outside(event:PointerEvent){if(ref.current?.open && !ref.current.contains(event.target as Node))ref.current.open=false;}
    function escape(event:KeyboardEvent){if(event.key==='Escape' && ref.current?.open){ref.current.open=false;ref.current.querySelector<HTMLElement>('summary')?.focus();}}
    document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',escape);};
  },[]);
  return ref;
}
export function SiteMobileMenu({children}:{children:ReactNode}) {const ref=useMenuDismiss();return <details ref={ref} className={styles.mobileMenu} onClick={event=>{if((event.target as Element).closest('a')&&ref.current)ref.current.open=false;}}><summary><Menu size={20} aria-hidden="true"/><span>전체 메뉴</span><ChevronDown size={13} className={styles.menuChevron} aria-hidden="true"/></summary><div className={styles.mobileMenuPanel}>{children}</div></details>;}
export function SiteAccountMenu({children}:{children:ReactNode}) {
  const ref=useMenuDismiss();
  return <details ref={ref} className={styles.accountMenu} onClick={event=>{if((event.target as Element).closest('a')&&ref.current)ref.current.open=false;}}><summary>마이페이지<ChevronDown size={13} aria-hidden="true"/></summary><div>{children}</div></details>;
}
const key='archive-sidebar-collapsed';
let memoryCollapsed=false;
let storageUnavailable=false;
function snapshot(){if(storageUnavailable)return memoryCollapsed;try{return localStorage.getItem(key)===null?memoryCollapsed:localStorage.getItem(key)==='true';}catch{storageUnavailable=true;return memoryCollapsed;}}
function subscribe(callback:()=>void){window.addEventListener('storage',callback);window.addEventListener('archive-sidebar',callback);return()=>{window.removeEventListener('storage',callback);window.removeEventListener('archive-sidebar',callback);};}
export function SidebarToggle(){const collapsed=useSyncExternalStore(subscribe,snapshot,()=>false);useEffect(()=>{document.documentElement.dataset.sidebar=collapsed?'collapsed':'expanded';},[collapsed]);return <button type="button" className={styles.sidebarToggle} aria-label={collapsed?'사이드바 펼치기':'사이드바 접기'} aria-expanded={!collapsed} aria-controls="site-sidebar-links" onClick={()=>{memoryCollapsed=!collapsed;try{localStorage.setItem(key,String(!collapsed));}catch{storageUnavailable=true;}window.dispatchEvent(new Event('archive-sidebar'));}}>{collapsed?<PanelLeftOpen size={18}/>:<PanelLeftClose size={18}/>}</button>;}
export function SiteBottomNavigation(){const ref=useMenuDismiss();const active=siteSection(usePathname(),useSearchParams().get('scope')||'');return <nav className={styles.bottomNav} aria-label="모바일 바로가기"><Link href="/" aria-current={active==='home'?'page':undefined}><House size={19}/><span>홈</span></Link><details ref={ref} className={styles.bottomGroup} onClick={event=>{if((event.target as Element).closest('a'))event.currentTarget.open=false;}}><summary aria-label="콘텐츠 메뉴" data-active={contentSections.includes(active)}><Library size={19} aria-hidden="true"/><span className={styles.bottomLabel}>콘텐츠<ChevronDown size={12} className={styles.menuChevron} aria-hidden="true"/></span></summary><div>{[...archiveNavigation.filter(item=>contentSections.includes(item.key)),...informationNavigation.filter(item=>item.key==='release-calendar')].map(item=><Link key={item.href} href={item.href} aria-current={active===item.key?'page':undefined}>{item.label}</Link>)}</div></details><Link href="/exchange-rates" aria-current={active==='exchange-rates'?'page':undefined}><ArrowLeftRight size={19}/><span>환율</span></Link><Link href="/departures" aria-current={active==='departures'?'page':undefined}><PlaneTakeoff size={19}/><span>출국안내</span></Link></nav>;}
