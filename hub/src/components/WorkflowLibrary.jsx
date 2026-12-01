import { useState } from 'react'
import { getLang } from '../lib/i18n.js'
import Icon from '../lib/icons.jsx'
import { STUDIO_WORKFLOWS } from '../data/studioWorkflows.js'
import './WorkflowLibrary.css'

const GROUPS=['all','design','content','commerce','reliability','automation']
const LABELS={
  fa:{heading:'۵۰ گردش‌کار هوشمند وردپرس',summary:'قابل جست‌وجو؛ هر کارت یک دستور قابل بررسی برای دستیار آماده می‌کند.',
    all:'همه',design:'طراحی',content:'محتوا و سئو',commerce:'فروش و رشد',reliability:'عملیات و امنیت',automation:'اتوماسیون',
    search:'جست‌وجوی گردش‌کار',select:'آماده کردن در چت',studio:'در استودیو طراحی',hint:'این‌ها دستورهای تخصصی هستند؛ برخی کارها به افزونه یا سرویس جانبی نیاز دارند. انتخاب کارت تغییری روی سایت اجرا نمی‌کند.',
    empty:'گردش‌کاری مطابق این جست‌وجو نیست.',
  },
  en:{heading:'50 smart WordPress workflows',summary:'Search curated workflows; selecting a card prepares a detailed request for your assistant.',
    all:'All',design:'Design',content:'Content & SEO',commerce:'Commerce',reliability:'Reliability',automation:'Automation',
    search:'Find workflows',select:'Prepare in chat',studio:'Use Design Studio',hint:'These are guided requests, not 50 deployed integrations. Some workflows require extra plugins or external data. Selecting does not change a site.',
    empty:'No matching workflows.',
  },
}
export default function WorkflowLibrary({ onSelect, onStudio }) {
  const locale=getLang()==='fa'?'fa':'en'
  const tr=LABELS[locale]
  const [open,setOpen]=useState(false)
  const [category,setCategory]=useState('all')
  const [query,setQuery]=useState('')
  const filtered=STUDIO_WORKFLOWS.filter(w=>{
    if(category!=='all'&&w.category!==category)return false
    if(!query.trim())return true
    const hay=[w.title.fa,w.title.en,w.prompt.fa,w.prompt.en].join(' ').toLowerCase()
    return hay.includes(query.trim().toLowerCase())
  })
  const choose=w=>{
    if(w.entry==='studio')onStudio?.()
    else onSelect?.(w.prompt[locale])
  }
  return <section className="dwp-workflows">
    <button className="dwp-workflows__toggle" type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open}>
      <Icon name="layout-grid" size={20}/>
      <span><strong>{tr.heading}</strong><small>{tr.summary}</small></span>
      <Icon name={open?'chevron-up':'chevron-down'} size={18}/>
    </button>
    {open&&<div className="dwp-workflows__body">
      <input type="search" className="dwp-workflows__search" placeholder={tr.search} value={query}
        onChange={e=>setQuery(e.target.value)} aria-label={tr.search}/>
      <div className="dwp-workflows__filters">
        {GROUPS.map(g=><button type="button" key={g} onClick={()=>setCategory(g)}
          aria-pressed={category===g} className={category===g?'active':''}>{tr[g]}</button>)}
      </div>
      <div className="dwp-workflows__grid">
        {filtered.map(w=><article key={w.id} className="dwp-workflows__card">
          <small>{tr[w.category]}</small>
          <h3>{w.title[locale]}</h3>
          <p>{w.prompt[locale]}</p>
          <button type="button" onClick={()=>choose(w)}>
            {w.entry==='studio'?tr.studio:tr.select} <Icon name="arrow-up-right" size={14}/>
          </button>
        </article>)}
        {!filtered.length&&<p>{tr.empty}</p>}
      </div>
      <p className="dwp-workflows__hint">{tr.hint}</p>
    </div>}
  </section>
}
