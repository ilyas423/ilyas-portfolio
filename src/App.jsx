import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { projects, services, capabilities, site } from './data'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({ ignoreMobileResize: true })

/* ── hooks ───────────────────────────────────────────── */
function useSmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({ duration: 1.15, lerp: 0.09, smoothWheel: true, wheelMultiplier: 1, touchMultiplier: 1.6 })
    window.__lenis = lenis
    lenis.on('scroll', ScrollTrigger.update)
    const raf = (t) => lenis.raf(t * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)
    return () => { gsap.ticker.remove(raf); lenis.destroy(); window.__lenis = null }
  }, [])
}
const scrollToId = (id) => {
  if (window.__lenis) window.__lenis.scrollTo(id, { duration: 1.6 })
  else document.querySelector(id)?.scrollIntoView({ behavior: 'smooth' })
}

/* ── primitives ──────────────────────────────────────── */
function Magnetic({ children, strength = 0.35, className = '' }) {
  const ref = useRef(null)
  const onMove = (e) => {
    const el = ref.current; if (!el) return
    const r = el.getBoundingClientRect()
    gsap.to(el, {
      x: (e.clientX - r.left - r.width / 2) * strength,
      y: (e.clientY - r.top - r.height / 2) * strength,
      duration: 0.7, ease: 'power3.out',
    })
  }
  const onLeave = () => gsap.to(ref.current, { x: 0, y: 0, duration: 1, ease: 'elastic.out(1,0.35)' })
  return <div ref={ref} onMouseMove={onMove} onMouseLeave={onLeave} className={className} style={{ willChange: 'transform' }}>{children}</div>
}

function SplitText({ text, as: Tag = 'h2', className = '', delay = 0, stagger = 0.05, trigger = true }) {
  const ref = useRef(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(ref.current.querySelectorAll('.st-word'), {
        yPercent: 118, duration: 1.15, ease: 'expo.out', stagger, delay,
        ...(trigger ? { scrollTrigger: { trigger: ref.current, start: 'top 90%', once: true } } : {}),
      })
    }, ref)
    return () => ctx.revert()
  }, [delay, stagger, trigger, text])
  const words = text.split(' ')
  return (
    <Tag ref={ref} className={className}>
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]">
          <span className="st-word inline-block will-change-transform">
            {w}{i < words.length - 1 ? '\u00A0' : ''}
          </span>
        </span>
      ))}
    </Tag>
  )
}

/* ── cursor ──────────────────────────────────────────── */
function Cursor() {
  const dotRef = useRef(null), ringRef = useRef(null), labelRef = useRef(null)
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches) return
    const dot = dotRef.current, ring = ringRef.current, label = labelRef.current
    if (!dot || !ring) return
    gsap.set([dot, ring], { xPercent: -50, yPercent: -50 })
    gsap.set(ring, { scale: 0 })
    const xDot = gsap.quickTo(dot, 'x', { duration: 0.1, ease: 'power3' })
    const yDot = gsap.quickTo(dot, 'y', { duration: 0.1, ease: 'power3' })
    const xRing = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3' })
    const yRing = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3' })
    let visible = false
    const onMove = (e) => {
      if (!visible) { visible = true; gsap.to([dot, ring], { opacity: 1, duration: 0.3 }) }
      xDot(e.clientX); yDot(e.clientY); xRing(e.clientX); yRing(e.clientY)
    }
    const setHover = (type) => {
      if (type === 'play') {
        label.textContent = 'PLAY'
        gsap.to(ring, { scale: 2.9, backgroundColor: 'rgba(199,255,74,0.12)', borderColor: '#C7FF4A', duration: 0.45, ease: 'power3.out' })
        gsap.to(dot, { scale: 0, duration: 0.3 }); gsap.to(label, { opacity: 1, duration: 0.3 })
      } else {
        label.textContent = ''
        gsap.to(ring, { scale: 2.1, backgroundColor: 'rgba(139,108,255,0.12)', borderColor: 'rgba(139,108,255,0.9)', duration: 0.45, ease: 'power3.out' })
        gsap.to(dot, { scale: 0.35, duration: 0.3 })
      }
    }
    const reset = () => {
      label.textContent = ''
      gsap.to(ring, { scale: 1, backgroundColor: 'transparent', borderColor: 'rgba(244,244,240,0.45)', duration: 0.45, ease: 'power3.out' })
      gsap.to(dot, { scale: 1, duration: 0.3 }); gsap.to(label, { opacity: 0, duration: 0.2 })
    }
    const onOver = (e) => { const el = e.target.closest?.('[data-cursor]'); if (el) setHover(el.dataset.cursor) }
    const onOut = (e) => { if (e.target.closest?.('[data-cursor]')) reset() }
    const onDown = () => gsap.to(ring, { scale: 0.75, duration: 0.2 })
    const onUp = (e) => { const el = e.target.closest?.('[data-cursor]'); if (el) setHover(el.dataset.cursor); else gsap.to(ring, { scale: 1, duration: 0.3 }) }
    gsap.to(ring, { scale: 1, duration: 0.6, delay: 1.6, ease: 'power3.out' })
    window.addEventListener('mousemove', onMove)
    document.addEventListener('mouseover', onOver)
    document.addEventListener('mouseout', onOut)
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseover', onOver)
      document.removeEventListener('mouseout', onOut)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
    }
  }, [])
  return (
    <div className="pointer-events-none fixed inset-0 z-[100] hidden md:block">
      <div ref={ringRef} className="fixed left-0 top-0 h-10 w-10 rounded-full border border-bone/45 opacity-0" style={{ willChange: 'transform' }}>
        <span ref={labelRef} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[9px] uppercase tracking-[0.2em] text-lime opacity-0" />
      </div>
      <div ref={dotRef} className="fixed left-0 top-0 h-1.5 w-1.5 rounded-full bg-bone opacity-0" style={{ willChange: 'transform' }} />
    </div>
  )
}

/* ── loader ──────────────────────────────────────────── */
function Loader({ onDone }) {
  const root = useRef(null), counterRef = useRef(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      const c = { v: 0 }
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => onDone?.() })
      tl.from('.loader-letter', { yPercent: 130, duration: 1.05, stagger: 0.07 })
        .to(c, { v: 100, duration: 2.1, ease: 'power2.inOut', onUpdate: () => { if (counterRef.current) counterRef.current.textContent = String(Math.round(c.v)).padStart(3, '0') } }, 0)
        .to('.loader-bar-fill', { scaleX: 1, duration: 2.1, ease: 'power2.inOut' }, 0)
        .to('.loader-letter', { yPercent: -130, duration: 0.85, stagger: 0.05, ease: 'expo.inOut' }, 2.3)
        .to('.loader-meta', { opacity: 0, duration: 0.4 }, 2.4)
        .to(root.current, { yPercent: -100, duration: 1.15, ease: 'expo.inOut' }, 2.7)
    }, root)
    return () => ctx.revert()
  }, [onDone])
  return (
    <div ref={root} className="fixed inset-0 z-[95] flex flex-col justify-between overflow-hidden bg-ink px-6 py-8 md:px-12 md:py-10" style={{ willChange: 'transform' }}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[60vw] w-[60vw] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet/10 blur-[140px]" />
      <div className="loader-meta relative flex items-center justify-between font-display text-[10px] uppercase tracking-[0.35em] text-bone/45">
        <span>Portfolio 2026</span><span className="hidden md:block">Video Editor / Motion Designer</span>
      </div>
      <div className="relative flex flex-1 items-center justify-center">
        <h1 className="flex font-display text-[16vw] font-medium leading-none tracking-tightest md:text-[11vw]">
          {'ILYAS'.split('').map((l, i) => (
            <span key={i} className="inline-block overflow-hidden pb-[0.06em]">
              <span className="loader-letter inline-block will-change-transform">{l}</span>
            </span>
          ))}
        </h1>
      </div>
      <div className="loader-meta relative">
        <div className="mb-3 h-px w-full overflow-hidden bg-bone/10">
          <div className="loader-bar-fill h-full w-full origin-left scale-x-0 bg-lime" />
        </div>
        <div className="flex items-center justify-between font-display text-[10px] uppercase tracking-[0.35em] text-bone/45">
          <span>Loading experience</span><span ref={counterRef} className="text-lime">000</span>
        </div>
      </div>
    </div>
  )
}

/* ── nav ─────────────────────────────────────────────── */
const NAV_LINKS = [
  { label: 'Work', id: '#work' },
  { label: 'Showcase', id: '#showcase' },
  { label: 'About', id: '#about' },
  { label: 'Services', id: '#services' },
]

function Nav({ ready }) {
  const navRef = useRef(null)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    if (!ready) return
    gsap.from(navRef.current, { y: -40, opacity: 0, duration: 1, ease: 'expo.out', delay: 0.3 })
    let last = 0
    const st = ScrollTrigger.create({
      start: 0, end: 'max',
      onUpdate: (self) => {
        const y = self.scroll()
        const down = y > last
        last = y
        if (y > 160 && down) gsap.to(navRef.current, { yPercent: -120, duration: 0.45, ease: 'power3.out' })
        else gsap.to(navRef.current, { yPercent: 0, duration: 0.45, ease: 'power3.out' })
      },
    })
    return () => st.kill()
  }, [ready])
  const go = (e, id) => { e.preventDefault(); setOpen(false); scrollToId(id) }
  return (
    <>
      <header ref={navRef} className="fixed left-0 top-0 z-[80] w-full px-5 py-5 md:px-10 md:py-7">
        <div className="glass mx-auto flex max-w-[1600px] items-center justify-between rounded-full border border-bone/10 px-5 py-3 md:px-7">
          <a href="#top" onClick={(e) => go(e, '#top')} data-cursor="hover" className="font-display text-sm font-semibold tracking-[0.24em] text-bone">
            ILYAS<span className="text-lime">.</span>
          </a>
          <nav className="hidden items-center gap-9 md:flex">
            {NAV_LINKS.map((l) => (
              <a key={l.id} href={l.id} onClick={(e) => go(e, l.id)} data-cursor="hover" className="group relative font-display text-[11px] uppercase tracking-[0.22em] text-bone/60 transition-colors hover:text-bone">
                {l.label}
                <span className="absolute -bottom-1 left-0 h-px w-0 bg-lime transition-all duration-300 group-hover:w-full" />
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Magnetic strength={0.25} className="hidden md:block">
              <a href={site.whatsapp} target="_blank" rel="noreferrer" data-cursor="hover" className="flex items-center gap-2 rounded-full bg-bone px-5 py-2.5 font-display text-[11px] font-medium uppercase tracking-[0.18em] text-ink transition-colors hover:bg-lime">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" />Let's talk
              </a>
            </Magnetic>
            <button onClick={() => setOpen(v => !v)} aria-label="Menu" data-cursor="hover" className="flex h-10 w-10 flex-col items-center justify-center gap-[5px] rounded-full border border-bone/15 md:hidden">
              <span className={`h-px w-4 bg-bone transition-transform duration-300 ${open ? 'translate-y-[3px] rotate-45' : ''}`} />
              <span className={`h-px w-4 bg-bone transition-transform duration-300 ${open ? '-translate-y-[3px] -rotate-45' : ''}`} />
            </button>
          </div>
        </div>
      </header>
      <div className={`fixed inset-0 z-[79] flex flex-col justify-center bg-ink/95 px-8 backdrop-blur-xl transition-all duration-500 md:hidden ${open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'}`}>
        <nav className="flex flex-col gap-2">
          {[...NAV_LINKS, { label: 'Contact', id: '#contact' }].map((l, i) => (
            <a key={l.id} href={l.id} onClick={(e) => go(e, l.id)}
              className="font-display text-[13vw] leading-[1.05] tracking-tight text-bone transition-colors hover:text-lime"
              style={{ transitionDelay: `${i * 40}ms`, transform: open ? 'translateY(0)' : 'translateY(24px)', opacity: open ? 1 : 0, transitionProperty: 'transform,opacity,color', transitionDuration: '600ms' }}
            >
              {l.label}
            </a>
          ))}
        </nav>
      </div>
    </>
  )
}

/* ── hero ────────────────────────────────────────────── */
const MARQUEE = ['REELS', 'MUSIC VIDEOS', 'BRAND FILMS', 'MOTION SYSTEMS', 'TITLE SEQUENCES']

function Hero({ start }) {
  const root = useRef(null)
  useEffect(() => {
    if (!start) return
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'expo.out' } })
        .from('.hero-word', { yPercent: 118, duration: 1.35, stagger: 0.075 })
        .from('.hero-fade', { y: 26, opacity: 0, duration: 1, stagger: 0.1 }, '-=0.95')
        .from('.hero-blob', { scale: 0.75, opacity: 0, duration: 1.8, stagger: 0.15 }, 0)
      gsap.to('.hero-title', { yPercent: -14, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
      gsap.to('.hero-blob', { yPercent: 22, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true } })
    }, root)
    return () => ctx.revert()
  }, [start])
  return (
    <section id="top" ref={root} className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden px-5 pb-8 pt-28 md:px-10 md:pb-10 md:pt-32">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="hero-blob absolute -left-[15vw] top-[8vh] h-[45vw] w-[45vw] rounded-full bg-violet/25 blur-[120px] md:blur-[160px]" />
        <div className="hero-blob absolute -right-[10vw] bottom-[5vh] h-[38vw] w-[38vw] rounded-full bg-lime/10 blur-[110px] md:blur-[150px]" />
        <div className="absolute left-1/2 top-1/2 h-px w-[80vw] -translate-x-1/2 bg-gradient-to-r from-transparent via-bone/10 to-transparent" />
      </div>
      <div className="relative mx-auto w-full max-w-[1600px]">
        <div className="hero-fade mb-8 flex flex-wrap items-center gap-x-4 gap-y-2 font-display text-[10px] uppercase tracking-[0.3em] text-bone/50">
          <span className="flex items-center gap-2">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-70" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lime" />
            </span>
            Available for freelance — 2026
          </span>
          <span className="hidden h-3 w-px bg-bone/20 sm:block" />
          <span className="hidden sm:block">{site.location}</span>
        </div>
        <h1 className="hero-title font-display font-medium leading-[0.86] tracking-tightest">
          <span className="mask-line text-[15vw] md:text-[10.5vw]">
            {['VIDEO','EDITOR'].map((w) => <span key={w} className="hero-word mr-[0.18em] inline-block will-change-transform">{w}</span>)}
          </span>
          <span className="mask-line text-[15vw] md:text-[10.5vw]">
            <span className="hero-word mr-[0.18em] inline-block text-outline will-change-transform">&</span>
            <span className="hero-word inline-block text-lime will-change-transform">MOTION</span>
          </span>
          <span className="mask-line text-[15vw] md:text-[10.5vw]">
            <span className="hero-word mr-[0.18em] inline-block will-change-transform">DESIGNER</span>
          </span>
        </h1>
      </div>
      <div className="relative mx-auto mt-14 w-full max-w-[1600px]">
        <div className="flex flex-col gap-10 md:flex-row md:items-end md:justify-between">
          <p className="hero-fade max-w-md text-sm leading-relaxed text-bone/55 md:text-base">
            I cut, grade and animate films for artists, brands and studios who care
            about the details. Six years of turning raw footage into something you
            feel before you understand.
          </p>
          <div className="hero-fade flex items-center gap-8">
            <Magnetic strength={0.4}>
              <button onClick={() => scrollToId('#work')} data-cursor="hover" className="group flex items-center gap-3 rounded-full border border-bone/20 px-6 py-4 font-display text-[11px] uppercase tracking-[0.2em] text-bone transition-colors hover:border-lime hover:text-lime">
                View selected work
                <span className="inline-block transition-transform duration-300 group-hover:translate-y-0.5">↓</span>
              </button>
            </Magnetic>
            <div className="hidden items-center gap-4 font-display text-[10px] uppercase tracking-[0.25em] text-bone/40 sm:flex">
              <a href={site.instagram} target="_blank" rel="noreferrer" data-cursor="hover" className="transition-colors hover:text-bone">IG</a>
              <span className="h-3 w-px bg-bone/20" />
              <a href={site.whatsapp} target="_blank" rel="noreferrer" data-cursor="hover" className="transition-colors hover:text-bone">WA</a>
            </div>
          </div>
        </div>
        <div className="relative mt-12 overflow-hidden border-y border-bone/[0.08] py-3">
          <div className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
            {[...MARQUEE, ...MARQUEE, ...MARQUEE, ...MARQUEE].map((t, i) => (
              <span key={i} className="flex items-center gap-8 font-display text-[10px] uppercase tracking-[0.35em] text-bone/35">
                {t}<span className="h-1 w-1 rounded-full bg-lime/70" />
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── project media / card / works ─────────────────────── */
function ProjectMedia({ project, videoRef, className = '', eager = false }) {
  const { video, poster, color, id, title } = project
  if (video) return <video ref={videoRef} src={video} poster={poster || undefined} muted loop playsInline preload="metadata" className={`h-full w-full object-cover ${className}`} />
  if (poster) return <img src={poster} alt={title} loading={eager ? 'eager' : 'lazy'} className={`h-full w-full object-cover ${className}`} />
  return (
    <div className={`relative h-full w-full overflow-hidden bg-[#0E0E13] ${className}`}>
      <div className="absolute inset-0" style={{ background: `radial-gradient(120% 90% at 20% 15%, ${color}38 0%, transparent 55%), radial-gradient(90% 80% at 85% 90%, ${color}22 0%, transparent 60%), linear-gradient(160deg, #12121a 0%, #0B0B0F 100%)` }} />
      <div className="absolute inset-0 opacity-[0.16]" style={{ backgroundImage: 'linear-gradient(to right, rgba(244,244,240,.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,244,240,.4) 1px, transparent 1px)', backgroundSize: '64px 64px', maskImage: 'radial-gradient(circle at 50% 50%, black, transparent 78%)', WebkitMaskImage: 'radial-gradient(circle at 50% 50%, black, transparent 78%)' }} />
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="font-display text-[22vw] font-medium leading-none md:text-[13vw]" style={{ color: `${color}18` }}>{id}</span>
      </div>
      <div className="absolute inset-x-6 bottom-5 flex items-center justify-between font-display text-[9px] uppercase tracking-[0.3em] text-bone/35">
        <span>{title}</span>
        <span className="flex items-center gap-1.5"><span className="h-1 w-1 rounded-full" style={{ background: color }} />placeholder</span>
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.03)_0px,rgba(255,255,255,0.03)_1px,transparent_1px,transparent_3px)] opacity-40" />
    </div>
  )
}

function ProjectCard({ project, index }) {
  const cardRef = useRef(null), mediaRef = useRef(null), parallaxRef = useRef(null), videoRef = useRef(null)
  const even = index % 2 === 0
const [isOpen, setIsOpen] = useState(false)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(parallaxRef.current, { yPercent: -7 }, { yPercent: 7, ease: 'none', scrollTrigger: { trigger: cardRef.current, start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.from(cardRef.current.querySelectorAll('.card-meta'), { y: 26, opacity: 0, duration: 1, stagger: 0.08, ease: 'expo.out', scrollTrigger: { trigger: cardRef.current, start: 'top 85%', once: true } })
    }, cardRef)
    return () => ctx.revert()
  }, [])
  const onEnter = () => {
    gsap.to(mediaRef.current, { scale: 1.045, duration: 1.1, ease: 'power3.out' })
    videoRef.current?.play?.().catch(() => {})
    gsap.to(cardRef.current.querySelector('.card-cta'), { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' })
  }
  const onLeave = () => {
    gsap.to(mediaRef.current, { scale: 1, duration: 1.1, ease: 'power3.out' })
    videoRef.current?.pause?.()
    gsap.to(cardRef.current.querySelector('.card-cta'), { opacity: 0, scale: 0.85, duration: 0.35, ease: 'power3.out' })
  }
  return (
    <article ref={cardRef} className={`group relative w-full ${even ? 'md:w-[86%]' : 'md:ml-auto md:w-[78%]'}`}>
      <<a href={project.href} onClick={(e) => { e.preventDefault(); setIsOpen(true) }} onMouseEnter={onEnter} onMouseLeave={onLeave} data-cursor="play" className="block"> onMouseEnter={onEnter} onMouseLeave={onLeave} data-cursor="play" className="block">
        <div ref={mediaRef} className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-[#101017] md:rounded-[28px]" style={{ willChange: 'transform' }}>
          <div ref={parallaxRef} className="absolute inset-[-8%]"><ProjectMedia project={project} videoRef={videoRef} /></div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent opacity-70" />
          <div className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-bone/10 md:rounded-[28px]" />
          <div className="pointer-events-none absolute left-4 top-4 flex flex-wrap gap-2 md:left-6 md:top-6">
            <span className="rounded-full border border-bone/15 bg-ink/40 px-3 py-1.5 font-display text-[9px] uppercase tracking-[0.22em] text-bone/70 backdrop-blur-md">{project.category}</span>
            <span className="rounded-full border border-bone/15 bg-ink/40 px-3 py-1.5 font-display text-[9px] uppercase tracking-[0.22em] text-bone/70 backdrop-blur-md">{project.duration}</span>
          </div>
          <div className="card-cta pointer-events-none absolute right-4 top-4 flex h-14 w-14 scale-90 items-center justify-center rounded-full bg-lime text-ink opacity-0 md:right-6 md:top-6 md:h-16 md:w-16">
            <span className="text-lg">▶</span>
          </div>
          <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between md:inset-x-6 md:bottom-6">
            <div className="flex flex-wrap gap-1.5">
              {project.tags.map(t => <span key={t} className="rounded-full bg-bone/10 px-2.5 py-1 font-display text-[9px] uppercase tracking-[0.18em] text-bone/70 backdrop-blur-sm">{t}</span>)}
            </div>
            <span className="font-display text-[10px] uppercase tracking-[0.25em] text-bone/50">{project.year}</span>
          </div>
        </div>
        <div className="mt-5 flex items-start justify-between gap-6 md:mt-7">
          <div className="flex items-start gap-4 md:gap-6">
            <span className="card-meta mt-1 font-display text-[10px] uppercase tracking-[0.25em] text-lime">{project.id}</span>
            <h3 className="card-meta font-display text-[8vw] font-medium leading-[0.95] tracking-tightest text-bone transition-colors duration-500 group-hover:text-lime md:text-[3.6vw]">{project.title}</h3>
          </div>
          <span className="card-meta hidden shrink-0 pt-2 text-right font-display text-[10px] uppercase tracking-[0.22em] text-bone/40 md:block">{project.client}</span>
        </div>
      </a>
    </article>
  ){isOpen && <Lightbox project={project} onClose={() => setIsOpen(false)} />}
}

function Works() {
  return (
    <section id="work" className="relative px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-14 flex flex-col gap-6 border-b border-bone/10 pb-8 md:mb-24 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-5 flex items-center gap-3 font-display text-[10px] uppercase tracking-[0.32em] text-bone/45">
              <span className="h-1 w-1 rounded-full bg-lime" />01 — Selected Works
            </div>
            <SplitText text="WORK THAT MOVES" className="font-display text-[11vw] font-medium leading-[0.9] tracking-tightest text-bone md:text-[6.2vw]" />
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-bone/45">A selection of recent cuts, grades and motion systems. Hover any frame to preview.</p>
        </div>
        <div className="flex flex-col gap-16 md:gap-28">
          {projects.map((p, i) => <ProjectCard key={p.id} project={p} index={i} />)}
        </div>
        <div className="mt-20 flex justify-center md:mt-28">
          <a href="#contact" data-cursor="hover" className="group flex items-center gap-4 font-display text-[11px] uppercase tracking-[0.3em] text-bone/50 transition-colors hover:text-lime">
            <span className="h-px w-12 bg-bone/25 transition-all duration-500 group-hover:w-20 group-hover:bg-lime" />
            More work on request
          </a>
        </div>
      </div>
    </section>
  )
}
/* ── lightbox ────────────────────────────────────────── */
function Lightbox({ project, onClose }) {
  const boxRef = useRef(null)

  useEffect(() => {
    if (window.__lenis) window.__lenis.stop()
    
    const ctx = gsap.context(() => {
      gsap.fromTo(boxRef.current, 
        { opacity: 0, scale: 0.95 }, 
        { opacity: 1, scale: 1, duration: 0.5, ease: 'power3.out' }
      )
    }, boxRef)
    
    return () => {
      ctx.revert()
      if (window.__lenis) window.__lenis.start()
    }
  }, [])

  return (
    <div 
      ref={boxRef} 
      className="fixed inset-0 z-[200] flex items-center justify-center bg-ink/95 p-4 md:p-10 backdrop-blur-xl"
    >
      {/* Close Button */}
      <button 
        onClick={onClose} 
        data-cursor="hover"
        className="absolute right-6 top-6 flex h-12 w-12 items-center justify-center rounded-full border border-bone/20 text-bone transition-colors hover:border-lime hover:bg-lime hover:text-ink md:right-10 md:top-10 md:h-16 md:w-16"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </button>

      {/* Video Container */}
      <div className="relative aspect-video w-full max-w-[1400px] overflow-hidden rounded-xl bg-black ring-1 ring-bone/20 shadow-[0_30px_100px_rgba(0,0,0,0.8)]">
        {project.video ? (
          <video 
            src={project.video} 
            autoPlay 
            controls 
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-bone/40 font-display">
            No video available
          </div>
        )}
      </div>
    </div>
  )
}
/* ── showcase ────────────────────────────────────────── */
function Showcase() {
  const sectionRef = useRef(null), previewRef = useRef(null)
  const [active, setActive] = useState(null)
  useEffect(() => {
    const section = sectionRef.current, preview = previewRef.current
    const xTo = gsap.quickTo(preview, 'x', { duration: 0.55, ease: 'power3' })
    const yTo = gsap.quickTo(preview, 'y', { duration: 0.55, ease: 'power3' })
    const onMove = (e) => {
      const r = preview.getBoundingClientRect()
      xTo(e.clientX - r.width / 2)
      yTo(e.clientY - r.height / 2)
    }
    section.addEventListener('mousemove', onMove)
    const ctx = gsap.context(() => {
      gsap.utils.toArray('.showcase-row').forEach((row) => {
        gsap.from(row, { y: 40, opacity: 0, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: row, start: 'top 92%', once: true } })
      })
    }, sectionRef)
    return () => { section.removeEventListener('mousemove', onMove); ctx.revert() }
  }, [])
  useEffect(() => {
    if (!previewRef.current) return
    gsap.to(previewRef.current, { opacity: active !== null ? 1 : 0, scale: active !== null ? 1 : 0.85, duration: 0.45, ease: 'power3.out' })
  }, [active])
  return (
    <section id="showcase" ref={sectionRef} className="relative overflow-hidden border-y border-bone/10 bg-[#0D0D12] px-5 py-24 md:px-10 md:py-36">
      <div className="pointer-events-none absolute -left-[20vw] top-1/2 h-[50vw] w-[50vw] -translate-y-1/2 rounded-full bg-violet/10 blur-[150px]" />
      <div className="relative mx-auto max-w-[1600px]">
        <div className="mb-12 flex flex-col gap-6 md:mb-20 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-5 flex items-center gap-3 font-display text-[10px] uppercase tracking-[0.32em] text-bone/45">
              <span className="h-1 w-1 rounded-full bg-lime" />02 — Interactive Showcase
            </div>
            <SplitText text="THE INDEX" className="font-display text-[11vw] font-medium leading-[0.9] tracking-tightest text-bone md:text-[6.2vw]" />
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-bone/45">Hover a title to preview the frame. Every project is a full post-production build.</p>
        </div>
        <div className="relative">
          {projects.map((p, i) => (
            <a key={p.id} href={p.href} data-cursor="hover" onMouseEnter={() => setActive(i)} onMouseLeave={() => setActive(null)}
              className="showcase-row group grid grid-cols-12 items-center gap-4 border-t border-bone/10 py-6 transition-colors duration-500 last:border-b hover:bg-bone/[0.02] md:py-9">
              <span className="col-span-2 font-display text-[10px] uppercase tracking-[0.25em] text-bone/35 transition-colors group-hover:text-lime md:col-span-1">{p.id}</span>
              <h3 className="col-span-10 font-display text-[7vw] font-medium leading-none tracking-tightest text-bone transition-all duration-500 group-hover:translate-x-2 group-hover:text-lime md:col-span-6 md:text-[3.4vw]">{p.title}</h3>
              <span className="col-span-6 col-start-3 font-display text-[10px] uppercase tracking-[0.22em] text-bone/40 md:col-span-2 md:col-start-auto">{p.category}</span>
              <span className="col-span-2 text-right font-display text-[10px] uppercase tracking-[0.22em] text-bone/40 md:col-span-2">{p.client}</span>
              <span className="col-span-2 text-right font-display text-[10px] uppercase tracking-[0.22em] text-bone/40 md:col-span-1">{p.year}</span>
            </a>
          ))}
        </div>
      </div>
      <div ref={previewRef} className="pointer-events-none fixed left-0 top-0 z-[70] hidden h-[220px] w-[320px] overflow-hidden rounded-2xl opacity-0 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] ring-1 ring-bone/15 md:block" style={{ willChange: 'transform' }}>
        {active !== null && <ProjectMedia project={projects[active]} className="h-full w-full" eager />}
      </div>
    </section>
  )
}

/* ── about ───────────────────────────────────────────── */
const ABOUT_PARAGRAPH = "I'm Ilyas — a video editor and motion designer building stories that move. For six years I've cut, graded and animated films for artists, brands and studios who care about the details. My work lives where rhythm meets emotion: the pause before the drop, the frame that lands a second too late, the type that hits exactly on the beat."
const STATS = [
  { value: 140, suffix: '+', label: 'Projects delivered' },
  { value: 6, suffix: 'yrs', label: 'Behind the timeline' },
  { value: 48, suffix: '+', label: 'Clients & studios' },
]

function About() {
  const root = useRef(null), paraRef = useRef(null), imgRef = useRef(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.to('.about-word', { opacity: 1, ease: 'none', stagger: 0.35, scrollTrigger: { trigger: paraRef.current, start: 'top 82%', end: 'bottom 55%', scrub: 0.6 } })
      gsap.fromTo(imgRef.current, { yPercent: -10 }, { yPercent: 10, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.utils.toArray('.stat-num').forEach((el) => {
        const target = Number(el.dataset.value)
        const obj = { v: 0 }
        gsap.to(obj, { v: target, duration: 1.8, ease: 'power2.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true }, onUpdate: () => { el.textContent = Math.round(obj.v) } })
      })
      gsap.from('.stat-item', { y: 30, opacity: 0, duration: 1, stagger: 0.12, ease: 'expo.out', scrollTrigger: { trigger: '.stat-item', start: 'top 92%', once: true } })
    }, root)
    return () => ctx.revert()
  }, [])
  const words = ABOUT_PARAGRAPH.split(' ')
  return (
    <section id="about" ref={root} className="relative px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-14 flex items-center gap-3 font-display text-[10px] uppercase tracking-[0.32em] text-bone/45 md:mb-24">
          <span className="h-1 w-1 rounded-full bg-lime" />03 — About
        </div>
        <div className="grid grid-cols-1 gap-14 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-4">
            <div className="relative aspect-[3/4] overflow-hidden rounded-[20px] bg-[#12121a] md:rounded-[28px]">
              <div ref={imgRef} className="absolute inset-[-10%]">
                <div className="absolute inset-0 bg-[radial-gradient(120%_100%_at_30%_0%,rgba(139,108,255,0.45),transparent_60%),radial-gradient(100%_100%_at_80%_100%,rgba(199,255,74,0.22),transparent_55%),linear-gradient(180deg,#16161f,#0B0B0F)]" />
                <div className="absolute inset-0 flex items-end justify-center">
                  <span className="mb-[-4%] font-display text-[28vw] leading-none tracking-tightest text-bone/[0.06] md:text-[13vw]">I</span>
                </div>
                <div className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.04)_0px,rgba(255,255,255,0.04)_1px,transparent_1px,transparent_4px)] opacity-50" />
              </div>
              <div className="pointer-events-none absolute inset-0 rounded-[20px] ring-1 ring-inset ring-bone/10 md:rounded-[28px]" />
              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between font-display text-[9px] uppercase tracking-[0.28em] text-bone/50">
                <span>Portrait</span><span>Casablanca</span>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {capabilities.slice(0, 4).map(c => (
                <span key={c} className="rounded-full border border-bone/12 px-3 py-1.5 font-display text-[9px] uppercase tracking-[0.18em] text-bone/55">{c}</span>
              ))}
            </div>
          </div>
          <div className="md:col-span-8 md:pl-10">
            <SplitText text="STORY FIRST. MOTION SECOND." className="mb-8 font-display text-[9vw] font-medium leading-[0.92] tracking-tightest text-bone md:text-[4.4vw]" />
            <p ref={paraRef} className="max-w-3xl font-display text-lg leading-[1.45] tracking-tight text-bone md:text-[1.7vw] md:leading-[1.4]">
              {words.map((w, i) => <span key={i} className="about-word opacity-[0.14]">{w}{' '}</span>)}
            </p>
            <div className="mt-14 grid grid-cols-3 gap-4 border-t border-bone/10 pt-8 md:mt-20">
              {STATS.map(s => (
                <div key={s.label} className="stat-item">
                  <div className="flex items-baseline gap-1 font-display text-3xl font-medium text-lime md:text-5xl">
                    <span className="stat-num" data-value={s.value}>0</span>
                    <span className="text-base md:text-xl">{s.suffix}</span>
                  </div>
                  <div className="mt-2 font-display text-[9px] uppercase leading-relaxed tracking-[0.2em] text-bone/40 md:text-[10px]">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── services ────────────────────────────────────────── */
function ServiceRow({ service, isOpen, onToggle, index }) {
  const bodyRef = useRef(null), rowRef = useRef(null)
  useEffect(() => {
    const el = bodyRef.current
    if (!el) return
    gsap.to(el, { height: isOpen ? el.scrollHeight : 0, opacity: isOpen ? 1 : 0, duration: 0.65, ease: 'power3.inOut' })
  }, [isOpen])
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(rowRef.current, { y: 34, opacity: 0, duration: 0.9, delay: index * 0.05, ease: 'expo.out', scrollTrigger: { trigger: rowRef.current, start: 'top 92%', once: true } })
    }, rowRef)
    return () => ctx.revert()
  }, [index])
  return (
    <div ref={rowRef} className={`group border-t border-bone/10 transition-colors duration-500 last:border-b ${isOpen ? 'bg-bone/[0.025]' : 'hover:bg-bone/[0.015]'}`}>
      <button onClick={onToggle} data-cursor="hover" className="flex w-full items-center gap-4 px-1 py-6 text-left md:gap-8 md:py-8">
        <span className={`font-display text-[10px] uppercase tracking-[0.25em] transition-colors ${isOpen ? 'text-lime' : 'text-bone/30 group-hover:text-lime/70'}`}>{service.id}</span>
        <span className={`flex-1 font-display text-[7vw] font-medium leading-none tracking-tightest transition-colors duration-500 md:text-[3.2vw] ${isOpen ? 'text-lime' : 'text-bone group-hover:text-bone/80'}`}>{service.title}</span>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-500 md:h-11 md:w-11 ${isOpen ? 'rotate-45 border-lime bg-lime text-ink' : 'border-bone/20 text-bone/60 group-hover:border-bone/50'}`}>
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 1v10M1 6h10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" /></svg>
        </span>
      </button>
      <div ref={bodyRef} className="h-0 overflow-hidden opacity-0">
        <div className="grid gap-6 pb-8 pl-1 md:grid-cols-12 md:gap-10 md:pl-14">
          <p className="max-w-2xl text-sm leading-relaxed text-bone/55 md:col-span-8 md:text-base">{service.blurb}</p>
          <div className="flex flex-wrap content-start gap-2 md:col-span-4">
            {service.tags.map(t => <span key={t} className="rounded-full border border-bone/12 px-3 py-1.5 font-display text-[9px] uppercase tracking-[0.18em] text-bone/50">{t}</span>)}
          </div>
        </div>
      </div>
    </div>
  )
}

function Services() {
  const [open, setOpen] = useState(0)
  return (
    <section id="services" className="relative px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1600px]">
        <div className="mb-12 flex flex-col gap-6 md:mb-20 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="mb-5 flex items-center gap-3 font-display text-[10px] uppercase tracking-[0.32em] text-bone/45">
              <span className="h-1 w-1 rounded-full bg-lime" />04 — Capabilities
            </div>
            <SplitText text="WHAT I DO" className="font-display text-[11vw] font-medium leading-[0.9] tracking-tightest text-bone md:text-[6.2vw]" />
          </div>
          <p className="max-w-xs text-sm leading-relaxed text-bone/45">Full post-production, one pair of hands. Click a capability to expand.</p>
        </div>
        <div>
          {services.map((s, i) => (
            <ServiceRow key={s.id} service={s} index={i} isOpen={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
          ))}
        </div>
      </div>
    </section>
  )
}

/* ── contact ─────────────────────────────────────────── */
const CONTACT_LINKS = [
  { label: 'WhatsApp', handle: '+213 654 749 282', href: site.whatsapp, accent: true },
  { label: 'Instagram', handle: '@next_time_xd', href: site.instagram },
 { label: 'Email', handle: site.email, href: `https://mail.google.com/mail/?view=cm&fs=1&to=${site.email}`, target: '_blank' },
]

function Contact() {
  const root = useRef(null)
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.contact-link', { y: 30, opacity: 0, duration: 1, stagger: 0.1, ease: 'expo.out', scrollTrigger: { trigger: '.contact-link', start: 'top 92%', once: true } })
      gsap.from('.contact-ring', { scale: 0.6, opacity: 0, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: '.contact-ring', start: 'top 90%', once: true } })
    }, root)
    return () => ctx.revert()
  }, [])
  return (
    <section id="contact" ref={root} className="relative overflow-hidden px-5 pt-24 md:px-10 md:pt-36">
      <div className="pointer-events-none absolute left-1/2 top-0 h-[60vw] w-[60vw] -translate-x-1/2 rounded-full bg-violet/15 blur-[160px]" />
      <div className="relative mx-auto max-w-[1600px]">
        <div className="mb-14 flex items-center gap-3 font-display text-[10px] uppercase tracking-[0.32em] text-bone/45">
          <span className="h-1 w-1 rounded-full bg-lime" />05 — Contact
        </div>
        <SplitText text="LET'S MAKE SOMETHING" className="font-display text-[12vw] font-medium leading-[0.88] tracking-tightest text-bone md:text-[7.4vw]" />
        <div className="flex flex-wrap items-baseline gap-x-[0.2em]">
          <SplitText text="CINEMATIC" className="font-display text-[12vw] font-medium leading-[0.88] tracking-tightest text-lime md:text-[7.4vw]" />
          <span className="font-display text-[12vw] leading-[0.88] tracking-tightest text-outline md:text-[7.4vw]">.</span>
        </div>
        <div className="mt-16 grid gap-12 border-t border-bone/10 pt-12 md:mt-24 md:grid-cols-12 md:gap-8">
          <div className="md:col-span-5">
            <p className="max-w-sm text-sm leading-relaxed text-bone/50">Available for freelance projects, long-term collaborations and creative direction. Tell me what you're making — I'll tell you how it should move.</p>
            <div className="mt-8 flex flex-col gap-1">
              {CONTACT_LINKS.map(l => (
                <a key={l.label} href={l.href} target="_blank" rel="noreferrer" data-cursor="hover" className="contact-link group flex items-center justify-between border-b border-bone/10 py-4 transition-colors hover:border-lime">
                  <div className="flex items-center gap-4">
                    <span className="font-display text-[10px] uppercase tracking-[0.25em] text-bone/35">{l.label}</span>
                    <span className={`font-display text-base tracking-tight transition-colors md:text-lg ${l.accent ? 'text-lime' : 'text-bone group-hover:text-lime'}`}>{l.handle}</span>
                  </div>
                  <span className="text-bone/30 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-lime">↗</span>
                </a>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-center md:col-span-7 md:justify-end">
            <Magnetic strength={0.3}>
              <a href={site.whatsapp} target="_blank" rel="noreferrer" data-cursor="hover" className="contact-ring group relative flex h-48 w-48 items-center justify-center rounded-full border border-bone/15 md:h-64 md:w-64">
                <svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full animate-spin [animation-duration:22s]">
                  <defs><path id="circlePath" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs>
                  <text className="fill-bone/45 font-display text-[11px] uppercase tracking-[0.34em]">
                    <textPath href="#circlePath">START A PROJECT • LET'S TALK • START A PROJECT • LET'S TALK •</textPath>
                  </text>
                </svg>
                <span className="flex h-20 w-20 items-center justify-center rounded-full bg-lime text-ink transition-transform duration-500 group-hover:scale-110 md:h-24 md:w-24">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M6 18L18 6M18 6H9M18 6v9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              </a>
            </Magnetic>
          </div>
        </div>
        <div className="relative mt-16 overflow-hidden border-y border-bone/10 py-4 md:mt-24">
          <div className="animate-marquee-fast flex w-max items-center gap-10 whitespace-nowrap">
            {[...capabilities, ...capabilities, ...capabilities].map((c, i) => (
              <span key={i} className="flex items-center gap-10 font-display text-[10px] uppercase tracking-[0.32em] text-bone/30">
                {c}<span className="h-1 w-1 rounded-full bg-violet/70" />
              </span>
            ))}
          </div>
        </div>
        <footer className="flex flex-col gap-6 py-10 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <span className="font-display text-sm font-semibold tracking-[0.24em] text-bone">ILYAS<span className="text-lime">.</span></span>
            <span className="font-display text-[9px] uppercase tracking-[0.25em] text-bone/30">© {new Date().getFullYear()} — All rights reserved</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 font-display text-[9px] uppercase tracking-[0.25em] text-bone/35">
            <span>{site.location}</span>
            <span className="hidden h-3 w-px bg-bone/15 md:block" />
            <span>Designed & built with intent</span>
            <a href="#top" onClick={(e) => { e.preventDefault(); window.__lenis?.scrollTo(0, { duration: 1.8 }) }} data-cursor="hover" className="transition-colors hover:text-lime">Back to top ↑</a>
          </div>
        </footer>
      </div>
    </section>
  )
}

/* ── app ─────────────────────────────────────────────── */
export default function App() {
  const [loaded, setLoaded] = useState(false)
  useSmoothScroll()
  useEffect(() => {
    const lenis = window.__lenis
    if (!lenis) return
    if (loaded) {
      lenis.start()
      requestAnimationFrame(() => ScrollTrigger.refresh())
    } else {
      lenis.stop()
    }
  }, [loaded])
  return (
    <div className="relative min-h-screen bg-ink text-bone antialiased">
      <Cursor />
      <div className="grain" aria-hidden="true" />
      {!loaded && <Loader onDone={() => setLoaded(true)} />}
      <Nav ready={loaded} />
      <main>
        <Hero start={loaded} />
        <Works />
        <Showcase />
        <About />
        <Services />
        <Contact />
      </main>
    </div>
  )
}