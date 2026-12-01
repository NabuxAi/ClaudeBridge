import { useEffect, useState } from 'react'
import { site as siteApi } from '../lib/api.js'
import { getLang } from '../lib/i18n.js'
import Icon from '../lib/icons.jsx'
import './DesignStudio.css'

// The preview below is structural: Gutenberg/Elementor/shortcode editors may
// apply the active theme's typography and spacing after a draft is created.
function PlanPreview({ plan }) {
  const p=plan.palette
  return <div className="dwp-studio__mock" style={{ background:p.background, color:p.ink }}>
    <div className="dwp-studio__mock-nav" style={{ borderColor:p.accent }}>
      <span>{plan.title}</span>
      <span style={{ color:p.accent }}>● ● ●</span>
    </div>
    <div className="dwp-studio__mock-hero">
      <small style={{ color:p.accent }}>{plan.hero.eyebrow}</small>
      <h3>{plan.hero.headline}</h3>
      <p>{plan.hero.description}</p>
      {plan.hero.cta&&<span className="dwp-studio__mock-cta" style={{ background:p.accent }}>{plan.hero.cta}</span>}
    </div>
    <div className="dwp-studio__mock-grid">
      {plan.sections.map((sec,i)=><section key={i} className="dwp-studio__mock-section">
        <h4>{sec.heading}</h4><p>{sec.description}</p>
        {!!sec.bullets?.length&&<ul>{sec.bullets.map((v,j)=><li key={j}>{v}</li>)}</ul>}
      </section>)}
    </div>
  </div>
}

async function fileData(file) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type)) throw new Error('PNG / JPEG / WebP only')
  if (file.size>12*1024*1024) throw new Error('Image over 12 MB; resize before uploading.')
  if (file.size<=650*1024) {
    return await new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result)
      reader.onerror=()=>reject(new Error('Could not read image'))
      reader.readAsDataURL(file)
    })
  }
  const bitmap=await createImageBitmap(file)
  try {
    const scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height))
    const canvas=document.createElement('canvas')
    canvas.width=Math.max(1,Math.round(bitmap.width*scale))
    canvas.height=Math.max(1,Math.round(bitmap.height*scale))
    const ctx=canvas.getContext('2d')
    if(!ctx)throw new Error('Image conversion is not supported in this browser.')
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
    for(const quality of [.86,.72,.58,.44,.3]){
      const result=canvas.toDataURL('image/jpeg',quality)
      if(result.length<930000)return result
    }
    throw new Error('Image is still too large after compression.')
  } finally { bitmap.close?.() }
}

const help = { en: {
  title:'Design Studio — website/image to WordPress',intro:'Compare the builders installed on this site, generate an original page concept from a reference, then create an editable draft.',
  open:'Open Design Studio',website:'Website link',image:'Screenshot / image',url:'Public HTTPS reference link',
  brief:'Your business and content requirements',mode:'WordPress editor',auto:'Automatic — recommended',preview:'Analyze and preview',
  busy:'Analyzing reference…',create:'Create a WordPress draft',saving:'Creating draft…',empty:'The visual model and live WordPress connection must be configured.',
  imageHint:'Images are compressed locally. Public links are captured using WordPress.com mShots; the reference image is sent to your configured AI provider.',
  visualNote:'Illustrative preview, not a pixel-perfect screenshot of the WordPress theme.',draft:'Draft created — open in WordPress',
  noBuilders:'No verified builder adapters available for this site.',notSupported:'Unavailable on this site',
  experimental:'Experimental', compare:'Compare builders',consent:'I have permission to use this reference as visual inspiration, and allow it to be processed by the configured AI provider.',risk:'No active theme, published page, or existing layout is changed. Drafts are made only after you click Create.',
}, fa: {
  title:'استودیو طراحی — تبدیل سایت یا عکس به وردپرس',intro:'سازنده‌های نصب‌شده را مقایسه کن، از مرجع تصویری یک طراحی اصیل بساز و سپس پیش‌نویس قابل ویرایش ایجاد کن.',
  open:'باز کردن استودیو طراحی',website:'لینک سایت',image:'عکس / اسکرین‌شات',url:'آدرس HTTPS عمومی سایت مرجع',
  brief:'توضیح کسب‌وکار و محتوای مورد نیاز',mode:'ویرایشگر وردپرس',auto:'خودکار — پیشنهاد سیستم',preview:'تحلیل و پیش‌نمایش',
  busy:'در حال تحلیل مرجع…',create:'ساخت پیش‌نویس وردپرس',saving:'در حال ساخت پیش‌نویس…',empty:'اتصال وردپرس و مدل هوش مصنوعی تصویری باید تنظیم شده باشند.',
  imageHint:'عکس در مرورگر فشرده می‌شود. از لینک عمومی با WordPress.com mShots تصویر گرفته می‌شود و برای تحلیل به مدل AI تنظیم‌شده فرستاده می‌شود.',
  visualNote:'نمایش تقریبی ساختار است؛ نمای نهایی دقیق قالب وردپرس نیست.',draft:'پیش‌نویس ساخته شد — باز کردن در وردپرس',
  noBuilders:'آداپتر تأییدشده‌ای در این سایت پیدا نشد.',notSupported:'برای این سایت فعال نیست',
  experimental:'آزمایشی',compare:'مقایسه سازنده‌ها',consent:'برای الهام گرفتن از این مرجع مجوز دارم و پردازش آن توسط مدل هوش مصنوعی تنظیم‌شده را می‌پذیرم.',
  risk:'قالب فعال، صفحات منتشرشده و محتوای فعلی تغییر نمی‌کند. تنها پس از کلیک، پیش‌نویس ساخته می‌شود.',
}}
export default function DesignStudio({ siteId, openSignal = 0 }) {
  const tr=help[getLang()]||help.en
  const [opened,setOpened]=useState(openSignal>0)
  const [mode,setMode]=useState('url')
  const [url,setUrl]=useState('')
  const [imageData,setImageData]=useState('')
  const [brief,setBrief]=useState('')
  const [builder,setBuilder]=useState('auto')
  const [catalog,setCatalog]=useState(null)
  const [loading,setLoading]=useState(false)
  const [error,setError]=useState('')
  const [preview,setPreview]=useState(null)
  const [draft,setDraft]=useState(null)
  const [busyDraft,setBusyDraft]=useState(false)
  const [consent,setConsent]=useState(false)

  useEffect(()=>{
    let alive=true
    siteApi(siteId).designBuilders().then(d=>{if(alive)setCatalog(d)}).catch(e=>{if(alive)setError(e.message||String(e))})
    return ()=>{alive=false}
  },[siteId])
  async function onFile(e) {
    setError('');setPreview(null);setDraft(null)
    const f=e.target.files?.[0]
    if(!f){setImageData('');return}
    try {setImageData(await fileData(f))}
    catch(err){setImageData('');setError(err.message)}
  }
  async function onPreview() {
    setError('');setPreview(null);setDraft(null);setLoading(true)
    try {
      const params={builder,locale:getLang(),brief:brief.trim(),consent,
        ...(mode==='url'?{url:url.trim()}:{imageData})}
      const data=await siteApi(siteId).designPreview(params)
      setPreview(data)
    }catch(e){setError(e.message||String(e))}
    finally{setLoading(false)}
  }
  async function onCreate() {
    if(!preview?.id)return
    setBusyDraft(true);setError('')
    try{setDraft(await siteApi(siteId).designDraft(preview.id))}
    catch(e){setError(e.message||String(e))}
    finally{setBusyDraft(false)}
  }
  const ready=catalog?.paired&&catalog?.configured
  return <section className="dwp-studio" id="dwp-design-studio">
    <button type="button" className="dwp-studio__toggle" aria-expanded={opened} onClick={()=>setOpened(v=>!v)}>
      <Icon name="palette" size={20}/>
      <span><strong>{tr.title}</strong><small>{tr.intro}</small></span>
      <Icon name={opened?'chevron-up':'chevron-down'} size={18}/>
    </button>
    {opened&&<div className="dwp-studio__body">
      {(!ready)&&<div className="dwp-studio__warning" role="note">{tr.empty}</div>}
      {error&&<div className="dwp-studio__warning" role="alert">{error}</div>}
      <div className="dwp-studio__choices" role="group" aria-label={tr.title}>
        <button type="button" className={mode==='url'?'active':''} onClick={()=>{setMode('url');setPreview(null)}}>{tr.website}</button>
        <button type="button" className={mode==='image'?'active':''} onClick={()=>{setMode('image');setPreview(null)}}>{tr.image}</button>
      </div>
      {mode==='url'?
        <input className="dwp-studio__input" type="url" inputMode="url" placeholder={tr.url} value={url} onChange={e=>{setUrl(e.target.value);setPreview(null)}} />:
        <input className="dwp-studio__input" type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} />}
      <label className="dwp-studio__field">{tr.brief}
        <textarea rows={2} className="dwp-studio__input" value={brief} maxLength={600} onChange={e=>{setBrief(e.target.value);setPreview(null)}} />
      </label>
      <label className="dwp-studio__field">{tr.mode}
        <select className="dwp-studio__input" value={builder} onChange={e=>{setBuilder(e.target.value);setPreview(null)}}>
          <option value="auto">{tr.auto}{catalog?.recommended?' ('+catalog.recommended+')':''}</option>
          {(catalog?.builders||[]).map(b=><option key={b.id} value={b.id} disabled={!b.available}>
            {b.label} · {b.score}/100{b.experimental?' · '+tr.experimental:''}{b.available?'':' · '+tr.notSupported}
          </option>)}
        </select>
      </label>
      {!!catalog?.builders?.length&&<details className="dwp-studio__compare">
        <summary>{tr.compare}</summary>
        <div className="dwp-studio__builders">
          {catalog.builders.map(b=><div key={b.id}>
            <strong>{b.label} <span>{b.score}/100</span></strong>
            <small>{b.available?'✓ ': '× '}{b.reason}</small>
          </div>)}
        </div>
      </details>}
      <small className="dwp-studio__hint">{tr.imageHint}</small>
      <small className="dwp-studio__hint">{tr.risk}</small>
      <label className="dwp-studio__field" style={{display:'flex',alignItems:'flex-start',gap:8,fontWeight:400}}>
        <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} style={{marginTop:3}}/>
        <span>{tr.consent}</span>
      </label>
      <button type="button" className="dwp-studio__primary" disabled={!consent||!ready||loading||(mode==='url'?!url.trim():!imageData)}
        onClick={onPreview}>{loading?tr.busy:tr.preview}</button>
      {preview&&<div className="dwp-studio__result">
        <p><strong>{preview.builder}</strong> · {preview.blocks} blocks/sections</p>
        <PlanPreview plan={preview.plan}/>
        <small className="dwp-studio__hint">{tr.visualNote}</small>
        {preview.warning&&<small className="dwp-studio__hint">{preview.warning}</small>}
        {!draft?<button type="button" className="dwp-studio__primary" disabled={busyDraft} onClick={onCreate}>
          {busyDraft?tr.saving:tr.create}</button>:
          <div className="dwp-studio__success">{tr.draft}{draft.editUrl&&<a href={draft.editUrl} target="_blank" rel="noopener noreferrer">↗</a>} · #{draft.postId}</div>}
      </div>}
    </div>}
  </section>
}
