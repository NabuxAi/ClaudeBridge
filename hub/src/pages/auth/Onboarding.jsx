import { Fragment, useEffect, useRef, useState } from 'react'
import SiteReach from '../../components/SiteReach.jsx'
import { useNavigate } from 'react-router-dom'
import Icon from '../../lib/icons.jsx'
import { Button, Input } from '../../components/index.js'
import { account, ApiError } from '../../lib/api.js'
import { useAuth } from '../../lib/auth.jsx'
import Trans from '../../components/Trans.jsx'
import { t, digits } from '../../lib/i18n.js'

// A reload mid-pairing used to destroy the one-time shared secret forever:
// the pairing endpoint returns it only in the POST /sites response and never
// again, so the only "recovery" was creating a duplicate site. Keep the
// pairing payload in sessionStorage (this tab only) while the pairing step is
// open, and drop it the moment the user leaves the step on purpose.
const PAIRING_KEY = 'wpagentra.onboarding.pairing'

function readPairing() {
  try {
    const raw = sessionStorage.getItem(PAIRING_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function keepPairing(site) {
  try { sessionStorage.setItem(PAIRING_KEY, JSON.stringify(site)) } catch { /* storage unavailable — the secret still shows below; a reload just loses it */ }
}

function dropPairing() {
  try { sessionStorage.removeItem(PAIRING_KEY) } catch { /* ignore */ }
}

const STEPS = [
  { n: 1, label: 'onboarding.steps.connect' },
  { n: 2, label: 'onboarding.steps.pair' },
  { n: 3, label: 'onboarding.steps.firstCheck' },
]

const Shell = ({ activeStep, children }) => (
  // Padding lives in .ob-shell (polish-auth.css) so a media query can tighten
  // it on phones — the fixed 40px gutters were part of the mobile overflow.
  <div className="ob-shell" style={{ minHeight: '100vh', background: 'var(--gd-bg-app)', fontFamily: 'var(--gd-font-sans)', color: 'var(--gd-text)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 30 }}>
      <span style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--gd-primary)', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="shield-check" size={19} /></span>
      <span style={{ fontWeight: 800, fontSize: 16 }}>WP<b style={{ color: 'var(--gd-primary)' }}>Agentra</b></span>
    </div>
    {/* Fluid step rail: steps shrink to a share of the row, connectors flex
        between 8 and 60px. Desktop keeps the exact 130 + 60 rhythm; below
        ~510px of content the rail compresses instead of overflowing. */}
    <div style={{ display: 'flex', alignItems: 'center', marginBottom: 34, width: '100%', maxWidth: 510 }}>
      {STEPS.map((s, i) => {
        const active = i <= activeStep
        return (
          <Fragment key={s.n}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7, width: 'min(130px, 31%)' }}>
              <span style={{ width: 34, height: 34, borderRadius: '50%', background: active ? 'var(--gd-primary)' : 'var(--gd-bg-surface)', border: active ? 'none' : '1.5px solid var(--gd-border-strong)', color: active ? '#fff' : 'var(--gd-text-muted)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>
                {i < activeStep ? <Icon name="check" size={17} strokeWidth={3} /> : digits(s.n)}
              </span>
              <span style={{ fontSize: 12.5, fontWeight: active ? 700 : 600, color: active ? 'var(--gd-primary)' : 'var(--gd-text-muted)', textAlign: 'center' }}>{t(s.label)}</span>
            </div>
            {i < STEPS.length - 1 && <span style={{ flex: '1 1 12px', minWidth: 8, maxWidth: 60, height: 2, background: i < activeStep ? 'var(--gd-primary)' : 'var(--gd-border-strong)', marginBottom: 22 }} />}
          </Fragment>
        )
      })}
    </div>
    <div className="ob-card" style={{ width: '100%', maxWidth: 640, background: 'var(--gd-bg-surface)', border: '1px solid var(--gd-border)', borderRadius: 'var(--gd-radius-xl)', boxShadow: 'var(--gd-shadow-md), inset 0 1px 0 var(--gd-highlight)' }}>
      {children}
    </div>
  </div>
)

const Row = ({ label, value, mono }) => {
  // Copy feedback is honest: "کپی شد" only after the clipboard promise
  // actually resolved. A denied permission or an insecure context says
  // "کپی نشد" instead of faking success on a pairing secret the user
  // depends on — and the value stays selectable in the row either way.
  const [copy, setCopy] = useState('idle') // idle | ok | failed
  const timer = useRef(null)
  const flash = (state) => {
    setCopy(state)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setCopy('idle'), 1400)
  }
  const doCopy = async () => {
    if (!navigator.clipboard?.writeText) { flash('failed'); return }
    try {
      await navigator.clipboard.writeText(value)
      flash('ok')
    } catch {
      flash('failed')
    }
  }
  return (
    <div style={{ marginBottom: 12 }}>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--gd-text-secondary)', marginBottom: 5 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'var(--gd-bg-inset)', border: '1px solid var(--gd-border)', borderRadius: 'var(--gd-radius-md)', padding: '9px 12px' }}>
        <span style={{ flex: 1, minWidth: 0, fontFamily: mono ? 'var(--gd-font-mono)' : undefined, fontSize: 13, wordBreak: 'break-all' }}>{value}</span>
        <Button
          variant="ghost" size="sm"
          leftIcon={copy === 'ok' ? 'check' : copy === 'failed' ? 'x' : 'copy'}
          onClick={doCopy}
          style={copy === 'failed' ? { color: 'var(--gd-danger-text)' } : undefined}
        >
          {copy === 'ok' ? t('onboarding.copied') : copy === 'failed' ? t('onboarding.copyFailed') : t('onboarding.copy')}
        </Button>
      </div>
    </div>
  )
}

export default function Onboarding() {
  const navigate = useNavigate()
  const { user } = useAuth()
  // Restored from sessionStorage when a reload happened mid-pairing (see
  // PAIRING_KEY above) — otherwise a fresh flow starts at the URL step.
  const restored = readPairing()
  const [phase, setPhase] = useState(restored ? 'pair' : 'input') // input → pair
  const [url, setUrl] = useState('') // never prefill a URL: a careless submit would create a real site record for a made-up domain
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [site, setSite] = useState(restored) // { id, pairing }
  const [detection, setDetection] = useState(null)
  const [confirmed, setConfirmed] = useState(false)
  const [checking, setChecking] = useState(false)
  const [canVerifyWordPress, setCanVerifyWordPress] = useState(false)
  const [accessRequest, setAccessRequest] = useState(null)
  // What each DigiWP server (international / Iran) saw, also when neither did.
  const [failedReach, setFailedReach] = useState(null)
  const discoveryRequest = useRef(null)
  useEffect(() => () => discoveryRequest.current?.abort(), [])

  const inspectAddress = async () => {
    if (discoveryRequest.current || !url.trim()) return
    const controller = new AbortController()
    discoveryRequest.current = controller
    setChecking(true); setErr(''); setConfirmed(false); setFailedReach(null)
    try {
      const result = await account.discoverSite(url, controller.signal)
      if (!controller.signal.aborted) setDetection(result)
    } catch (error) {
      if (!controller.signal.aborted) {
        setFailedReach(error?.data?.details?.reach || null)
        setErr(error instanceof ApiError && error.status < 500
          ? error.message
          : t('onboarding.input.discoveryFailed'))
      }
    } finally {
      if (discoveryRequest.current === controller) {
        discoveryRequest.current = null
        setChecking(false)
      }
    }
  }

  const editAddress = (value) => {
    discoveryRequest.current?.abort()
    discoveryRequest.current = null
    setChecking(false); setDetection(null); setConfirmed(false); setErr(''); setUrl(value); setFailedReach(null)
    setCanVerifyWordPress(false)
  }

  const createSite = async (e) => {
    e?.preventDefault()
    if (busy || checking) return
    if (!detection) { await inspectAddress(); return }
    if (!confirmed) return
    setBusy(true); setErr('')
    try {
      const res = await account.addSite({ name: detection.siteUrl })
      keepPairing(res)
      setSite(res)
      setPhase('pair')
    } catch (e2) {
      setErr(e2?.message || t('onboarding.input.failed'))
      setCanVerifyWordPress(e2?.data?.code === 'wordpress_access_available')
    } finally { setBusy(false) }
  }

  const requestWordPressAccess = async () => {
    setBusy(true); setErr('')
    try {
      const result = await account.requestWordPressAccess(detection.siteUrl)
      if (result.alreadyConnected) {
        navigate(`/site/${result.siteId}`)
        return
      }
      setAccessRequest(result)
      setPhase('wordpress')
    } catch (error) {
      setErr(error?.message || t('onboarding.wordpress.failed'))
    } finally { setBusy(false) }
  }

  const checkWordPressAccess = async () => {
    setBusy(true); setErr('')
    try {
      const sites = await account.sites()
      if (sites.some(({ id }) => id === accessRequest.siteId)) {
        navigate(`/site/${accessRequest.siteId}`)
      } else {
        setErr(t(Date.now() >= accessRequest.expiresAt ? 'onboarding.wordpress.expired' : 'onboarding.wordpress.pending'))
      }
    } catch (error) {
      setErr(error?.message || t('onboarding.wordpress.failed'))
    } finally { setBusy(false) }
  }

  const verify = async () => {
    setBusy(true); setErr('')
    try {
      await account.pingSite(site.id)
      dropPairing()
      navigate(`/site/${site.id}`)
    } catch (e2) {
      setErr(e2?.message || t('onboarding.pair.failed'))
    } finally { setBusy(false) }
  }

  if (phase === 'input') {
    return (
      <Shell activeStep={0}>
        <h2 style={{ fontSize: 23, fontWeight: 800, margin: 0 }}>{t('onboarding.input.title')}</h2>
        <p style={{ fontSize: 14, lineHeight: 1.75, color: 'var(--gd-text-secondary)', margin: '8px 0 22px' }}>
          {t('onboarding.input.sub')}
        </p>
        <form onSubmit={createSite}>
          <Input id="wordpress-address" label={t('onboarding.input.urlLabel')} value={url} leftIcon="globe" onChange={(e) => editAddress(e.target.value)} onBlur={() => { if (!detection) inspectAddress() }} placeholder={t('onboarding.input.urlPlaceholder')} hint={t('onboarding.input.urlHint')} aria-describedby="wordpress-discovery" autoComplete="url" autoCapitalize="none" spellCheck={false} disabled={busy} required dir="ltr" />
          <div id="wordpress-discovery" aria-live="polite" aria-busy={checking}>
            {checking && <p className="ob-checking" role="status"><Icon name="loader-2" size={17} />{t('onboarding.input.checking')}</p>}
            {detection && <section className="ob-location" aria-labelledby="wordpress-location-title">
              <div className="ob-location__heading"><Icon name="globe" size={20} /><strong id="wordpress-location-title">{t(`onboarding.input.location.${detection.kind}`)}</strong></div>
              <p>{t('onboarding.input.detectedNote')}</p>
              <dl className="ob-location__details">
                <div><dt>{t('onboarding.input.host')}</dt><dd dir="ltr">{detection.hostname}</dd></div>
                <div><dt>{t('onboarding.input.path')}</dt><dd dir="ltr">{detection.path}</dd></div>
              </dl>
              <div className="ob-location__address" dir="ltr">{detection.siteUrl}</div>
              {detection.reach && <SiteReach reach={detection.reach} />}
              {!detection.connectorDetected && <p className="ob-location__note">{t('onboarding.input.connectorMissing')}</p>}
              <label className="ob-location__confirm">
                <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} disabled={busy} required />
                <span>{t(`onboarding.input.confirm.${detection.kind}`)}</span>
              </label>
              <p className="ob-location__edit">{t('onboarding.input.editHint')}</p>
            </section>}
            {!detection && failedReach && <section className="ob-location"><SiteReach reach={failedReach} /></section>}
          </div>
          <div style={{ display: 'flex', gap: 11, background: 'var(--gd-info-bg)', border: '1px solid var(--gd-info-border)', borderRadius: 'var(--gd-radius-lg)', padding: '14px 16px', margin: '20px 0' }}>
            <Icon name="shield-check" size={18} style={{ color: 'var(--gd-info)', flex: '0 0 auto', marginTop: 1 }} />
            <div style={{ fontSize: 12.5, lineHeight: 1.7, color: 'var(--gd-info-text)' }}>
              <Trans k="onboarding.input.pluginNote" />
              <div style={{ marginTop: 10 }}>
                <a href="/wpagentra-connector.zip" download style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 700, color: 'var(--gd-info)', textDecoration: 'none' }}>
                  <Icon name="download" size={15} /> {t('onboarding.input.download')}
                </a>
              </div>
            </div>
          </div>
          {err && <div role="alert" className="gd-field__msg gd-field__msg--error" style={{ marginBottom: 12 }}>{err}</div>}
          <div className="ob-actions">
            {canVerifyWordPress && confirmed ? (
              <Button variant="primary" size="lg" loading={busy} type="button" onClick={requestWordPressAccess}>{t('onboarding.wordpress.begin')}</Button>
            ) : (
              <Button variant="primary" size="lg" leftIcon="plug" loading={busy || checking} disabled={!!detection && !confirmed} type="submit">{t(detection ? 'onboarding.input.submit' : 'onboarding.input.inspect')}</Button>
            )}
            <Button variant="ghost" size="lg" type="button" onClick={() => navigate('/app')}>{t('onboarding.input.later')}</Button>
          </div>
        </form>
      </Shell>
    )
  }

  if (phase === 'wordpress') {
    const adminUrl = new URL(detection.siteUrl)
    adminUrl.protocol = 'https:'
    adminUrl.pathname = '/wp-admin/tools.php'
    adminUrl.search = 'page=claude-bridge'
    adminUrl.hash = 'cb-wordpress-access'
    return (
      <Shell activeStep={1}>
        <h2 style={{ fontSize: 23, fontWeight: 800, margin: 0 }}>{t('onboarding.wordpress.begin')}</h2>
        <p>{t('onboarding.wordpress.instructions')}</p>
        <Row label={t('onboarding.wordpress.email')} value={user.email} mono />
        <Row label={t('onboarding.wordpress.code')} value={accessRequest.code} mono />
        <p><a href={adminUrl.href} target="_blank" rel="noopener noreferrer">{t('onboarding.wordpress.openPlugin')}</a></p>
        {err && <p role="alert" className="gd-field__msg gd-field__msg--error">{err}</p>}
        <div className="ob-actions">
          <Button variant="primary" size="lg" loading={busy} onClick={checkWordPressAccess}>{t('onboarding.wordpress.check')}</Button>
          <Button variant="ghost" size="lg" disabled={busy} onClick={requestWordPressAccess}>{t('onboarding.wordpress.newCode')}</Button>
        </div>
      </Shell>
    )
  }

  const p = site?.pairing || {}
  return (
    <Shell activeStep={1}>
      <h2 style={{ fontSize: 23, fontWeight: 800, margin: 0 }}>{t('onboarding.pair.title')}</h2>
      <p style={{ fontSize: 14, lineHeight: 1.75, color: 'var(--gd-text-secondary)', margin: '8px 0 20px' }}>
        <Trans k="onboarding.pair.sub" vars={{ name: site?.name || '' }} />
      </p>
      <Row label={t('onboarding.pair.serverUrl')} value={p.serverUrl} mono />
      <Row label={t('onboarding.pair.secret')} value={p.secret} mono />
      <div style={{ background: 'var(--gd-bg-subtle)', border: '1px solid var(--gd-border)', borderRadius: 'var(--gd-radius-lg)', padding: '14px 18px', margin: '16px 0' }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>{t('onboarding.pair.stepsTitle')}</div>
        <ol style={{ margin: 0, paddingInlineStart: 18, display: 'flex', flexDirection: 'column', gap: 7 }}>
          {(p.steps || []).map((s, i) => <li key={i} style={{ fontSize: 13, lineHeight: 1.7, color: 'var(--gd-text-secondary)' }}>{s}</li>)}
        </ol>
      </div>
      {err && <div className="gd-field__msg gd-field__msg--error" style={{ marginBottom: 12 }}>{err}</div>}
      <div className="ob-actions">
        <Button variant="primary" size="lg" leftIcon="plug-zap" loading={busy} onClick={verify}>{t('onboarding.pair.verify')}</Button>
        {/* Leaving the pairing step on purpose ends the one-time display: the
            stored copy is dropped, matching the "shown only once" promise. */}
        <Button variant="ghost" size="lg" onClick={() => { dropPairing(); navigate(`/site/${site.id}`) }}>{t('onboarding.pair.toPanel')}</Button>
      </div>
    </Shell>
  )
}
