import { useLayoutEffect, useRef, useCallback, useState, useEffect } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { animate } from 'animejs'
import barba from '@barba/core'
import Lenis from 'lenis'
import { Application as SplineApplication } from '@splinetool/runtime'
import splice from 'splice'
import * as THREE from 'three'
import './App.css'

gsap.registerPlugin(ScrollTrigger)

const vtx = `
uniform float uTime; uniform float uPixelRatio; uniform vec2 uMouse;
attribute float aScale; attribute float aPhase;
varying float vDistance; varying float vAlpha;
void main(){
  vec3 pos=position;
  float breath=sin(uTime*0.6+aPhase)*0.14+1.0;
  pos*=breath;
  vec2 tm=pos.xy-uMouse; float md=length(tm);
  float rep=smoothstep(2.8,0.0,md)*0.7;
  pos.xy+=normalize(tm+0.001)*rep;
  vec4 mv=modelViewMatrix*vec4(pos,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=aScale*uPixelRatio*30.0*(1.0/-mv.z);
  gl_PointSize=max(gl_PointSize,1.0);
  vDistance=length(position.xy)/6.0;
  vAlpha=smoothstep(14.0,2.0,-mv.z)*(0.5+0.5*breath);
}`

const frg = `
varying float vDistance; varying float vAlpha;
void main(){
  float d=length(gl_PointCoord-0.5);
  if(d>0.5)discard;
  float alpha=smoothstep(0.5,0.12,d)*vAlpha;
  vec3 pink=vec3(0.984,0.514,0.596);
  vec3 coral=vec3(1.0,0.698,0.737);
  vec3 white=vec3(0.95,0.93,0.92);
  vec3 c=mix(pink,coral,smoothstep(0.0,0.4,vDistance));
  c=mix(c,white,smoothstep(0.5,1.0,vDistance));
  alpha+=smoothstep(0.5,0.0,d)*0.4;
  gl_FragColor=vec4(c,alpha*0.75);
}`

const MODULES = [
  { icon:'⚡', title:'Digital Ticketing', description:'QR-powered entry with Apple Wallet and Google Pay. Transfer tickets instantly.', tag:'CORE' },
  { icon:'◈', title:'Indoor Wayfinding', description:'Centimeter-precision indoor positioning with AR overlays and crowd-aware re-routing.', tag:'SPATIAL' },
  { icon:'⌁', title:'Crowd Intelligence', description:'Anonymous device counting and live heatmap visualization with predictive alerts.', tag:'AI' },
  { icon:'◉', title:'Queue Management', description:'Virtual queue tokens with live wait estimates and turn notifications.', tag:'OPS' },
  { icon:'✦', title:'Mobile Ordering', description:'Premium dining via express pickup or seat-side delivery. 90-second fulfillment.', tag:'COMMERCE' },
]

const SCRAMBLE_CHARS = '!<>-_\\/[]{}—=+*^?#_ABCDEFGHIJ'

function App() {
  type SignInErrors = {
    email?: string
    password?: string
    form?: string
  }

  const pageRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const threeLayerRef = useRef<HTMLDivElement>(null)
  const splineCanvasRef = useRef<HTMLCanvasElement>(null)
  const cursorRef = useRef<HTMLDivElement>(null)
  const cursorDotRef = useRef<HTMLDivElement>(null)
  const preloaderRef = useRef<HTMLDivElement>(null)
  const spliceSeed = useRef<number>(String(splice).length % 11)
  const [preloaderDone, setPreloaderDone] = useState(false)
  const [signInOpen, setSignInOpen] = useState(false)
  const [signInEmail, setSignInEmail] = useState('')
  const [signInPassword, setSignInPassword] = useState('')
  const [signInSubmitting, setSignInSubmitting] = useState(false)
  const [signInSuccess, setSignInSuccess] = useState(false)
  const [signInErrors, setSignInErrors] = useState<SignInErrors>({})
  const [signInTouched, setSignInTouched] = useState({ email: false, password: false })

  const splitText = useCallback((sel: string) => {
    document.querySelectorAll<HTMLElement>(sel).forEach((el) => {
      const txt = el.textContent || ''
      el.innerHTML = ''
      el.setAttribute('aria-label', txt)
      ;[...txt].forEach((ch, i) => {
        const s = document.createElement('span')
        s.className = 'hero-title-char'
        s.style.setProperty('--char-index', String(i))
        s.textContent = ch === ' ' ? '\u00A0' : ch
        s.setAttribute('aria-hidden', 'true')
        el.appendChild(s)
      })
    })
  }, [])

  const scrambleText = useCallback((el: HTMLElement, finalText: string) => {
    let iteration = 0
    const interval = setInterval(() => {
      el.textContent = finalText.split('').map((ch, i) =>
        i < iteration ? ch : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)]
      ).join('')
      iteration += 1 / 2
      if (iteration >= finalText.length) { clearInterval(interval); el.textContent = finalText }
    }, 30)
  }, [])

  const addRipple = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    const btn = e.currentTarget, rect = btn.getBoundingClientRect()
    const rip = document.createElement('span')
    rip.className = 'ripple'
    const size = Math.max(rect.width, rect.height) * 2
    Object.assign(rip.style, { width: `${size}px`, height: `${size}px`, left: `${e.clientX - rect.left - size / 2}px`, top: `${e.clientY - rect.top - size / 2}px` })
    btn.appendChild(rip)
    gsap.fromTo(rip, { scale: 0, opacity: 1 }, { scale: 1, opacity: 0, duration: 0.6, ease: 'power2.out', onComplete: () => rip.remove() })
  }, [])

  const add3DTilt = useCallback((selector: string) => {
    document.querySelectorAll<HTMLElement>(selector).forEach((card) => {
      const onMove = (e: MouseEvent) => {
        const r = card.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - 0.5
        const y = (e.clientY - r.top) / r.height - 0.5
        gsap.to(card, { rotateY: x * 12, rotateX: -y * 8, duration: 0.4, ease: 'power2.out', transformPerspective: 800 })
      }
      const onLeave = () => gsap.to(card, { rotateY: 0, rotateX: 0, duration: 0.6, ease: 'elastic.out(1, 0.4)' })
      card.addEventListener('mousemove', onMove)
      card.addEventListener('mouseleave', onLeave)
    })
  }, [])

  const validateEmail = useCallback((value: string) => {
    if (!value.trim()) {
      return 'Email is required'
    }
    if (!/^\S+@\S+\.\S+$/.test(value.trim())) {
      return 'Enter a valid email address'
    }
    return undefined
  }, [])

  const validatePassword = useCallback((value: string) => {
    if (!value.trim()) {
      return 'Password is required'
    }
    if (value.length < 8) {
      return 'Password must be at least 8 characters'
    }
    return undefined
  }, [])

  const validateSignIn = useCallback((email: string, password: string) => {
    const errors: SignInErrors = {}
    const emailError = validateEmail(email)
    const passwordError = validatePassword(password)
    if (emailError) {
      errors.email = emailError
    }
    if (passwordError) {
      errors.password = passwordError
    }
    return errors
  }, [validateEmail, validatePassword])

  const openSignIn = useCallback((e: React.MouseEvent<HTMLButtonElement>) => {
    addRipple(e)
    setSignInEmail('')
    setSignInPassword('')
    setSignInErrors({})
    setSignInTouched({ email: false, password: false })
    setSignInSuccess(false)
    setSignInSubmitting(false)
    setSignInOpen(true)
  }, [addRipple])

  const handleSignInSubmit = useCallback((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (signInSubmitting) {
      return
    }

    setSignInTouched({ email: true, password: true })
    const errors = validateSignIn(signInEmail, signInPassword)
    if (errors.email || errors.password) {
      setSignInSuccess(false)
      setSignInErrors(errors)
      gsap.fromTo(
        '.signin-panel',
        { x: 0 },
        {
          keyframes: [
            { x: -10, duration: 0.06 },
            { x: 10, duration: 0.06 },
            { x: -8, duration: 0.05 },
            { x: 8, duration: 0.05 },
            { x: 0, duration: 0.05 },
          ],
          ease: 'power1.out',
        },
      )
      return
    }

    setSignInErrors({})
    setSignInSubmitting(true)
    setSignInSuccess(false)

    gsap.to('.signin-submit', {
      scale: 0.97,
      yoyo: true,
      repeat: 1,
      duration: 0.12,
      ease: 'power1.out',
    })

    window.setTimeout(() => {
      setSignInSubmitting(false)
      setSignInSuccess(true)
      setSignInErrors({ form: 'Access granted. Welcome to Kinetic.' })
      gsap.to('.signin-panel', {
        boxShadow: '0 28px 100px rgba(0, 0, 0, 0.45), 0 0 120px rgba(151, 255, 183, 0.18)',
        duration: 0.35,
        ease: 'power2.out',
      })

      window.setTimeout(() => {
        setSignInOpen(false)
      }, 950)
    }, 850)
  }, [signInEmail, signInPassword, signInSubmitting, validateSignIn])

  useEffect(() => {
    document.body.style.overflow = signInOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [signInOpen])

  useEffect(() => {
    if (!signInOpen) {
      return
    }

    const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
    timeline
      .fromTo(
        '.signin-page',
        { opacity: 0 },
        { opacity: 1, duration: 0.24 },
      )
      .fromTo(
        '.signin-shell',
        { opacity: 0, y: 28, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.48 },
        '-=0.08',
      )
      .fromTo(
        '.signin-bg',
        { scale: 0.9, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.7, stagger: 0.08 },
        '-=0.35',
      )
      .from(
        '.signin-anim',
        { opacity: 0, y: 14, duration: 0.35, stagger: 0.06 },
        '-=0.2',
      )

    const onEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSignInOpen(false)
      }
    }

    document.addEventListener('keydown', onEsc)
    return () => {
      document.removeEventListener('keydown', onEsc)
      timeline.kill()
    }
  }, [signInOpen])

  useLayoutEffect(() => {
    if (!pageRef.current) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let lenis: Lenis | null = null, tick: ((t: number, dt: number) => void) | null = null
    let updateScroll: (() => void) | null = null, barbaReady = false
    let resizeHandler: (() => void) | null = null, renderer: THREE.WebGLRenderer | null = null
    let scene: THREE.Scene | null = null, camera: THREE.PerspectiveCamera | null = null
    let particles: THREE.Points | null = null, galaxyMat: THREE.ShaderMaterial | null = null
    let splineApp: SplineApplication | null = null
    let heroMoveHandler: ((e: MouseEvent) => void) | null = null
    let heroLeaveHandler: (() => void) | null = null
    let globalMouseHandler: ((e: MouseEvent) => void) | null = null
    let renderThree = true, blurVel = 0, lastBlur = 0

    /* ── PRELOADER ── */
    const preloaderTl = gsap.timeline({
      onComplete: () => { setPreloaderDone(true) }
    })
    preloaderTl
      .to('.preloader-bar-fill', { width: '100%', duration: 1.8, ease: 'power2.inOut' })
      .to('.preloader-logo::after', { scaleX: 1, duration: 0.4 }, '-=1.2')
      .to('.preloader', { yPercent: -100, duration: 0.7, ease: 'power3.inOut' }, '+=0.2')
      .to('.curtain-panel', { scaleY: 0, duration: 0.6, stagger: 0.08, ease: 'power3.inOut' }, '-=0.4')

    const ctx = gsap.context(() => {
      if (reduced) { gsap.set('.preloader, .curtain', { display: 'none' }); return }

      barba.init({ transitions: [{
        name: 'k', leave: (d: { current: { container: Element } }) => gsap.to(d.current.container, { opacity: 0, duration: 0.24, ease: 'power1.out' }),
        enter: (d: { next: { container: Element } }) => gsap.fromTo(d.next.container, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.34, ease: 'power2.out' }),
      }], prevent: ({ el }: { el: Element | null }) => (el?.getAttribute('href') || '').startsWith('#') })
      barba.hooks.after(() => ScrollTrigger.refresh())
      barbaReady = true

      lenis = new Lenis({ duration: 1.05, lerp: 0.085, smoothWheel: true, syncTouch: true, wheelMultiplier: 0.9, touchMultiplier: 1.05 })
      lenisRef.current = lenis
      pageRef.current?.style.setProperty('--motion-blur', '0px')

      /* ── Cursor ── */
      if (cursorRef.current && cursorDotRef.current && window.innerWidth > 768) {
        const mC = gsap.quickTo(cursorRef.current, 'left', { duration: 0.35, ease: 'power3.out' })
        const mCY = gsap.quickTo(cursorRef.current, 'top', { duration: 0.35, ease: 'power3.out' })
        const mD = gsap.quickTo(cursorDotRef.current, 'left', { duration: 0.15, ease: 'power2.out' })
        const mDY = gsap.quickTo(cursorDotRef.current, 'top', { duration: 0.15, ease: 'power2.out' })
        globalMouseHandler = (e: MouseEvent) => {
          mC(e.clientX); mCY(e.clientY); mD(e.clientX); mDY(e.clientY)
          if (galaxyMat && threeLayerRef.current) {
            const r = threeLayerRef.current.getBoundingClientRect()
            galaxyMat.uniforms.uMouse.value.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1)).multiplyScalar(5)
          }
        }
        document.addEventListener('mousemove', globalMouseHandler)
        document.querySelectorAll('button,a,.intel-card,.module-card,.wayfinding-copy li,.stats-grid article,.concessions-media img').forEach((el) => {
          el.addEventListener('mouseenter', () => cursorRef.current?.classList.add('is-hovering'))
          el.addEventListener('mouseleave', () => cursorRef.current?.classList.remove('is-hovering'))
        })
      }

      /* ── Three.js Galaxy ── */
      if (threeLayerRef.current) {
        scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(58, 1, 0.1, 100); camera.position.z = 7
        renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
        renderer.setSize(threeLayerRef.current.clientWidth, threeLayerRef.current.clientHeight)
        threeLayerRef.current.appendChild(renderer.domElement)
        const cnt = 2200, pos = new Float32Array(cnt * 3), sc = new Float32Array(cnt), ph = new Float32Array(cnt)
        const ga = Math.PI * (3 - Math.sqrt(5))
        for (let i = 0; i < cnt; i++) {
          const rad = Math.sqrt(i / cnt) * 7.5, theta = i * ga, j = (Math.random() - 0.5) * 0.9
          pos[i*3] = Math.cos(theta) * rad + j; pos[i*3+1] = (Math.random()-0.5)*2.6+j*0.4; pos[i*3+2] = Math.sin(theta)*rad+j
          sc[i] = Math.random()*0.75+0.25; ph[i] = Math.random()*Math.PI*2
        }
        const geo = new THREE.BufferGeometry()
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
        geo.setAttribute('aScale', new THREE.BufferAttribute(sc, 1))
        geo.setAttribute('aPhase', new THREE.BufferAttribute(ph, 1))
        galaxyMat = new THREE.ShaderMaterial({ vertexShader: vtx, fragmentShader: frg, uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) }, uMouse: { value: new THREE.Vector2(99, 99) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
        particles = new THREE.Points(geo, galaxyMat); scene.add(particles)
        resizeHandler = () => { if (!threeLayerRef.current || !camera || !renderer) return; const w = threeLayerRef.current.clientWidth, h = threeLayerRef.current.clientHeight; camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h) }
        window.addEventListener('resize', resizeHandler)
        ScrollTrigger.create({ trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true, onUpdate: (s) => { if (particles) { particles.rotation.x = s.progress * 0.35; particles.rotation.z = s.progress * -0.18 } } })
        ScrollTrigger.create({ trigger: '.hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { renderThree = s.isActive } })
      }

      if (splineCanvasRef.current) {
        splineApp = new SplineApplication(splineCanvasRef.current)
        splineApp.load('https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode').then(() => gsap.to('.spline-canvas', { autoAlpha: 0, duration: 0.35 })).catch(() => gsap.to('.spline-canvas', { autoAlpha: 0, duration: 0.2 }))
      }

      updateScroll = () => ScrollTrigger.update()
      lenis.on('scroll', updateScroll)

      tick = (time: number, dt: number) => {
        lenis?.raf(time * 1000)
        blurVel *= 0.85; if (blurVel < 0.03) blurVel = 0
        if (Math.abs(blurVel - lastBlur) > 0.05) { lastBlur = blurVel; pageRef.current?.style.setProperty('--motion-blur', `${blurVel.toFixed(2)}px`) }
        if (renderThree && particles && renderer && scene && camera && galaxyMat) { galaxyMat.uniforms.uTime.value = time; particles.rotation.y += 0.00013 * dt; renderer.render(scene, camera) }
      }
      gsap.ticker.add(tick); gsap.ticker.lagSmoothing(0)

      /* ── TEXT SPLIT + ANIMATIONS ── */
      splitText('.hero-title-line')

      /* Entry timeline — delayed until preloader finishes */
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' }, delay: 2.2 })
      tl.from('.top-nav', { y: -28, opacity: 0, duration: 0.6 })
        .from('.hero-eyebrow', { y: 22, opacity: 0, duration: 0.5 }, '-=0.2')
        .from('.hero-title-char', { y: 80, opacity: 0, rotateX: -50, filter: 'blur(8px)', stagger: 0.02, duration: 0.9, ease: 'power4.out' }, '-=0.3')
        .from('.hero-copy', { y: 30, opacity: 0, duration: 0.6 }, '-=0.5')
        .from('.hero-actions', { y: 22, opacity: 0, duration: 0.5 }, '-=0.3')

      /* Floating geo shapes */
      gsap.fromTo('.geo-shape', { opacity: 0 }, { opacity: 0.5, duration: 1.5, stagger: 0.2, delay: 2.8, ease: 'power2.out' })
      gsap.to('.geo-shape--triangle', { y: -40, rotation: 180, duration: 14, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to('.geo-shape--circle', { y: 30, x: -20, scale: 1.2, duration: 11, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to('.geo-shape--diamond', { y: -25, rotation: 360, duration: 16, repeat: -1, ease: 'none' })
      gsap.to('.geo-shape--ring', { scale: 0.8, opacity: 0.3, duration: 10, repeat: -1, yoyo: true, ease: 'sine.inOut' })

      /* Anime.js */
      animate('.nav-links button', { opacity: [0, 1], translateY: [-10, 0], duration: 700, delay: (_e, i) => 2400 + i * 100, ease: 'outExpo' })
      animate('.hero-metric strong', { opacity: [0, 1], scale: [0.75, 1], translateY: [20, 0], duration: 900, delay: (_e, i) => 2800 + i * 180 + spliceSeed.current * 3, ease: 'outBack' })
      animate('.intel-icon', { translateY: [0, -10], duration: 1600, delay: (_e, i) => i * 200, loop: true, alternate: true, ease: 'inOutSine' })
      animate('.module-icon', { scale: [1, 1.1, 1], duration: 2200, delay: (_e, i) => i * 350, loop: true, ease: 'inOutQuad' })

      /* SVG line draws */
      const lines = document.querySelectorAll('.card-line-svg path')
      if (lines.length) animate(lines, { strokeDashoffset: [200, 0], duration: 1600, delay: (_e, i) => 900 + i * 220, ease: 'inOutCubic' })

      /* Stat counters */
      document.querySelectorAll('.stats-grid strong').forEach((el) => {
        const txt = el.textContent || '', m = txt.match(/(\d+)/)
        if (!m) return
        const tgt = parseInt(m[1], 10), sfx = txt.replace(m[1], '')
        ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => {
          const o = { v: 0 }; animate(o, { v: tgt, duration: 1400, ease: 'outExpo', onUpdate: () => { (el as HTMLElement).textContent = `${Math.round(o.v)}${sfx}` } })
        }})
      })

      /* Text scramble on section kickers */
      document.querySelectorAll<HTMLElement>('.section-kicker').forEach((el) => {
        const final = el.textContent || ''
        ScrollTrigger.create({ trigger: el, start: 'top 85%', once: true, onEnter: () => scrambleText(el, final) })
      })

      /* Clip-path section reveals */
      gsap.utils.toArray<HTMLElement>('.clip-reveal').forEach((sec) => {
        gsap.to(sec, { clipPath: 'inset(0 0 0 0)', opacity: 1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: sec, start: 'top 85%', once: true } })
      })

      /* 3D tilt on cards */
      add3DTilt('.intel-main-card, .intel-card, .module-card')

      /* GSAP scroll animations */
      gsap.to('.hero-image', { scale: 1.14, yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })

      if (window.innerWidth > 900) {
        gsap.to('.hero-eyebrow', { yPercent: -35, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
        gsap.to('.hero-title', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
        gsap.to('.hero-actions', { yPercent: 12, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      }

      gsap.to('.top-nav', { backgroundColor: 'rgba(10,10,10,0.95)', borderBottomColor: 'rgba(229,226,225,0.1)', duration: 0.22, scrollTrigger: { trigger: '.hero', start: 'top -20', end: 'top -24', toggleActions: 'play none none reverse' } })

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((sec) => {
        const items = sec.querySelectorAll('.reveal-item')
        if (!items.length) return
        gsap.from(items, { y: 50, opacity: 0, duration: 0.8, ease: 'power2.out', stagger: 0.12, scrollTrigger: { trigger: sec, start: 'top 82%' } })
      })

      /* Velocity skew */
      const skewTgts = gsap.utils.toArray<HTMLElement>('.section-title,.cta-title')
      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => {
        const v = Math.min(4, Math.abs(s.getVelocity()) / 1000), d = s.getVelocity() > 0 ? 1 : -1
        gsap.to(skewTgts, { skewY: v * d * 0.6, duration: 0.3, ease: 'power1.out' })
      }})

      gsap.to('.wayfinding-map img', { yPercent: -10, ease: 'none', scrollTrigger: { trigger: '.wayfinding', start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.to('.concessions-media img:first-child', { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.concessions', start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.to('.concessions-media img:last-child', { yPercent: 10, ease: 'none', scrollTrigger: { trigger: '.concessions', start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.to('.three-layer', { opacity: 0.15, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })

      gsap.to('.hero-orb-a', { x: 110, y: -70, scale: 1.25, duration: 8, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to('.hero-orb-b', { x: -90, y: 75, scale: 0.8, duration: 10, repeat: -1, yoyo: true, ease: 'sine.inOut' })
      gsap.to('.hero-orb-c', { x: 60, y: -45, scale: 1.4, duration: 12, repeat: -1, yoyo: true, ease: 'sine.inOut' })

      if (window.innerWidth > 1360) {
        const itl = gsap.timeline({ scrollTrigger: { trigger: '.intelligence', start: 'top top+=86', end: '+=95%', scrub: true, pin: true, anticipatePin: 1 } })
        itl.to('.intelligence .section-title', { yPercent: -22, opacity: 0.35 }, 0).to('.intel-main-card', { yPercent: -16, rotateX: 6 }, 0).to('.intel-side-cards', { yPercent: 20 }, 0)
        const ctl = gsap.timeline({ scrollTrigger: { trigger: '.concessions', start: 'top 86%', end: 'bottom top', scrub: true } })
        ctl.to('.concessions .section-title', { yPercent: -26, opacity: 0.35 }, 0).to('.concessions-media img:first-child', { yPercent: -22, scale: 1.07 }, 0).to('.concessions-media img:last-child', { yPercent: 22, scale: 1.07 }, 0)
      }

      /* Horizontal scroll modules */
      const mTrack = document.querySelector<HTMLElement>('.modules-track')
      if (mTrack && window.innerWidth > 768) {
        const total = mTrack.scrollWidth - window.innerWidth + 64
        gsap.to(mTrack, { x: -total, ease: 'none', scrollTrigger: { trigger: '.modules', start: 'top top', end: () => `+=${total}`, scrub: 1, pin: true, anticipatePin: 1, invalidateOnRefresh: true, onUpdate: (s) => {
          document.querySelectorAll('.modules-progress-dot').forEach((dot, i, all) => dot.classList.toggle('active', i === Math.min(all.length - 1, Math.floor(s.progress * all.length))))
        }}})
      }

      ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { blurVel = Math.max(blurVel, Math.min(2.2, Math.abs(s.getVelocity()) / 2800)) } })
      gsap.to('.marquee-track', { xPercent: -50, duration: 22, repeat: -1, ease: 'none' })

      /* Magnetic */
      gsap.utils.toArray<HTMLElement>('.nav-primary-btn,.nav-secondary-btn,.cta-ghost-btn,.cta-btn,.module-card,.signin-submit').forEach((el) => {
        const mX = gsap.quickTo(el, 'x', { duration: 0.34, ease: 'power3.out' }), mY = gsap.quickTo(el, 'y', { duration: 0.34, ease: 'power3.out' })
        const onM = (e: MouseEvent) => { const r = el.getBoundingClientRect(); mX((e.clientX - r.left - r.width / 2) * 0.1); mY((e.clientY - r.top - r.height / 2) * 0.12) }
        el.addEventListener('mousemove', onM); el.addEventListener('mouseleave', () => { mX(0); mY(0) })
      })

      /* Hero mouse parallax */
      const hEl = pageRef.current?.querySelector<HTMLElement>('.hero')
      if (hEl) {
        const hCX = gsap.quickTo('.hero-content', 'x', { duration: 0.4, ease: 'power3.out' }), hCY = gsap.quickTo('.hero-content', 'y', { duration: 0.4, ease: 'power3.out' })
        const hIX = gsap.quickTo('.hero-image', 'x', { duration: 0.55, ease: 'power3.out' }), hIY = gsap.quickTo('.hero-image', 'y', { duration: 0.55, ease: 'power3.out' })
        heroMoveHandler = (e: MouseEvent) => { const r = hEl.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; hCX(x * 20); hCY(y * 14); hIX(x * -24); hIY(y * -16) }
        heroLeaveHandler = () => { hCX(0); hCY(0); hIX(0); hIY(0) }
        hEl.addEventListener('mousemove', heroMoveHandler); hEl.addEventListener('mouseleave', heroLeaveHandler)
      }

      gsap.fromTo('.cta-inner', { y: 72, opacity: 0.25, scale: 0.88 }, { y: 0, opacity: 1, scale: 1, ease: 'none', scrollTrigger: { trigger: '.cta', start: 'top 92%', end: 'top 22%', scrub: true } })
      gsap.from('.footer-inner', { y: 52, opacity: 0, duration: 0.8, ease: 'power2.out', scrollTrigger: { trigger: '.footer', start: 'top 90%' } })

      if (progressRef.current) {
        gsap.set(progressRef.current, { scaleX: 0, transformOrigin: 'left center' })
        const setX = gsap.quickSetter(progressRef.current, 'scaleX')
        ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => setX(s.progress) })
      }
    }, pageRef)

    return () => {
      if (tick) gsap.ticker.remove(tick)
      if (lenis && updateScroll) lenis.off('scroll', updateScroll)
      if (globalMouseHandler) document.removeEventListener('mousemove', globalMouseHandler)
      const hEl = pageRef.current?.querySelector<HTMLElement>('.hero')
      if (hEl && heroMoveHandler) hEl.removeEventListener('mousemove', heroMoveHandler)
      if (hEl && heroLeaveHandler) hEl.removeEventListener('mouseleave', heroLeaveHandler)
      if (resizeHandler) window.removeEventListener('resize', resizeHandler)
      lenis?.destroy()
      if (particles) (particles.geometry as THREE.BufferGeometry).dispose()
      galaxyMat?.dispose(); renderer?.dispose()
      if (threeLayerRef.current && renderer?.domElement) threeLayerRef.current.removeChild(renderer.domElement)
      if (splineApp && typeof (splineApp as { dispose?: () => void }).dispose === 'function') (splineApp as { dispose: () => void }).dispose()
      if (barbaReady) barba.destroy()
      lenisRef.current = null; ctx.revert()
    }
  }, [splitText, scrambleText, add3DTilt])

  const jumpTo = (sel: string) => { const t = document.querySelector<HTMLElement>(sel); if (!t) return; lenisRef.current ? lenisRef.current.scrollTo(t, { offset: -60 }) : t.scrollIntoView({ behavior: 'smooth', block: 'start' }) }

  return (
    <div className="landing" ref={pageRef} data-barba="wrapper">
      {/* Preloader */}
      {!preloaderDone && (
        <div className="preloader" ref={preloaderRef}>
          <div className="preloader-inner">
            <div className="preloader-logo">KINETIC</div>
            <div className="preloader-bar"><div className="preloader-bar-fill" /></div>
            <div className="preloader-count">LOADING EXPERIENCE</div>
          </div>
        </div>
      )}
      <div className="curtain" aria-hidden="true">
        <div className="curtain-panel" /><div className="curtain-panel" /><div className="curtain-panel" /><div className="curtain-panel" /><div className="curtain-panel" />
      </div>

      <div className="noise-overlay" aria-hidden="true" />
      <div ref={cursorRef} className="custom-cursor" aria-hidden="true" />
      <div ref={cursorDotRef} className="custom-cursor-dot" aria-hidden="true" />

      <div className="scroll-progress" aria-hidden="true"><div ref={progressRef} className="scroll-progress-value" /></div>

      <nav className="top-nav">
        <div className="top-nav-inner content-wrap">
          <div className="brand">KINETIC</div>
          <div className="nav-links">
            <button type="button" onClick={() => jumpTo('#wayfinding')}>Venues</button>
            <button type="button" onClick={() => jumpTo('#intelligence')}>Performance</button>
            <button type="button" onClick={() => jumpTo('#modules')}>Modules</button>
            <button type="button" onClick={() => jumpTo('#concessions')}>Events</button>
            <button type="button" onClick={() => jumpTo('#footer')}>Support</button>
          </div>
          <div className="nav-actions">
            <button type="button" className="nav-secondary-btn" onClick={openSignIn}>Sign In</button>
            <button type="button" className="nav-primary-btn" onClick={addRipple}>Join Now</button>
          </div>
        </div>
      </nav>

      <main className="landing-main" data-barba="container" data-barba-namespace="home">
        <section className="hero reveal-section">
          <div className="aurora" aria-hidden="true"><div className="aurora-band" /><div className="aurora-band" /><div className="aurora-band" /></div>
          <div className="three-layer" ref={threeLayerRef} aria-hidden="true" />
          <canvas className="spline-canvas" ref={splineCanvasRef} aria-hidden="true" />
          <div className="geo-shapes" aria-hidden="true">
            <div className="geo-shape geo-shape--triangle" />
            <div className="geo-shape geo-shape--circle" />
            <div className="geo-shape geo-shape--diamond" />
            <div className="geo-shape geo-shape--cross" />
            <div className="geo-shape geo-shape--ring" />
          </div>
          <div className="hero-orb hero-orb-a" aria-hidden="true" />
          <div className="hero-orb hero-orb-b" aria-hidden="true" />
          <div className="hero-orb hero-orb-c" aria-hidden="true" />
          <img className="hero-image" src="https://lh3.googleusercontent.com/aida-public/AB6AXuDqqMY9KFldHVbASMgGkQVXadw7iQcoSNDyze-3ZMqf2aA0LtLsO4nAz59y_hrQN8rmzo7xt-jXh-K6cY2iQ9BLjTPOjO8rK6KSf8LhnYeaJmlfSPJI_svA4cs4qVuK7nNd2Zoalqhl2vSsNYU3BmUYjEy92M8meZlakaocYFbyw2AJnwYK6Qfg4XlPHkVnzDSz4ZBCn2UoidAfmVuvBEcCyGhv1uz3J0vsdKjej4HTGcmFw78aKO1WssrIFtMOiukfXBdRd48O07e7" alt="Arena interior" />
          <div className="hero-overlay" />
          <div className="content-wrap hero-content">
            <p className="hero-eyebrow reveal-item">NEXT GENERATION PLATFORM</p>
            <h1 className="hero-title"><span className="hero-title-line">THE FUTURE</span><span className="hero-title-line">OF LIVE EVENTS</span></h1>
            <div className="hero-actions reveal-item">
              <p className="hero-copy motion-blur">Experience venues that breathe. Kinetic Arena integrates high-velocity data and architectural motion to redefine how we witness the extraordinary.</p>
              <div className="hero-metrics">
                <div className="hero-metric"><strong>2.4ms</strong><span>LATENCY SYNC</span></div>
                <div className="metric-divider" />
                <div className="hero-metric"><strong>8K</strong><span>VISUAL FEED</span></div>
              </div>
            </div>
          </div>
        </section>

        <section className="intelligence reveal-section clip-reveal" id="intelligence">
          <div className="content-wrap">
            <p className="section-kicker reveal-item">SYSTEM CORE</p>
            <h2 className="section-title reveal-item motion-blur text-skew">REAL-TIME INTELLIGENCE</h2>
            <div className="marquee reveal-item" aria-hidden="true"><div className="marquee-track">
              <span>Kinetic Flow</span><span>Spatial AI</span><span>Live Telemetry</span><span>Predictive Routing</span><span>Immersive Ops</span><span>Phase Sync</span><span>High Fidelity Data</span><span>Kinetic Flow</span><span>Spatial AI</span><span>Live Telemetry</span>
            </div></div>
            <div className="intelligence-grid">
              <article className="intel-main-card reveal-item">
                <svg className="card-line-svg" viewBox="0 0 120 120" aria-hidden="true"><path d="M120,0 L120,80 Q120,120 80,120 L0,120" /></svg>
                <p className="item-kicker">NEURAL NETWORK</p><h3>Predictive Crowd Dynamics</h3>
                <p>Our proprietary AI models crowd flow in real-time, optimizing heatmaps and security response before bottlenecks occur.</p>
                <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCxnLDPFCxY9geVWxdk9ZTPUoAg2v-dBDobZKPZSymxkKmH7JCkLNkk0Zg-0AHTxUOzUEd_FU6UfAB9ULWrTxDzpWyrUOyzFLUaUNjwUGjJxBsrTTLpGhCuiL3a35Va7zGc3vryhkXZ8Rkr27MkY0h25bWZLOolocjgz7WPX1iiKJAkPIdCLgeYajBC93oiX57M-JbtpFw9QSMwIBh7IB0Z98PEXnxjNAqWuteCaDdK9qmnC0zSDDI5F2B5I4VLogguj2BlRHIXjJHL" alt="Data visualization" />
              </article>
              <div className="intel-side-cards reveal-item">
                <article className="intel-card"><svg className="card-line-svg" viewBox="0 0 120 120" aria-hidden="true"><path d="M120,0 L120,80 Q120,120 80,120 L0,120" /></svg><p className="intel-icon" style={{ position: 'relative' }}>⌁<span className="pulse-ring" aria-hidden="true" /></p><h4>Biometric Entry</h4><p>Zero-contact authentication using advanced thermal and facial mapping protocols.</p></article>
                <article className="intel-card"><svg className="card-line-svg" viewBox="0 0 120 120" aria-hidden="true"><path d="M120,0 L120,80 Q120,120 80,120 L0,120" /></svg><p className="intel-icon" style={{ position: 'relative' }}>◈<span className="pulse-ring" aria-hidden="true" /></p><h4>Live Multi-cam</h4><p>Switch between 40+ spectator angles directly from your mobile dashboard.</p></article>
              </div>
            </div>
          </div>
        </section>

        <section className="modules reveal-section" id="modules">
          <div className="modules-inner">
            <div className="modules-header"><p className="section-kicker reveal-item">PLATFORM MODULES</p><h2 className="section-title reveal-item motion-blur text-skew">THE FULL STACK</h2></div>
            <div className="modules-track-wrapper"><div className="modules-track">
              {MODULES.map((m, i) => (<article key={m.title} className={`module-card reveal-item ${i % 2 === 0 ? 'gradient-border' : ''}`}><div className="module-icon">{m.icon}</div><span className="module-tag">{m.tag}</span><h3>{m.title}</h3><p>{m.description}</p></article>))}
            </div></div>
            <div className="modules-progress" aria-hidden="true">{MODULES.map((m, i) => (<div key={m.title} className={`modules-progress-dot ${i === 0 ? 'active' : ''}`} />))}</div>
          </div>
        </section>

        <section className="wayfinding reveal-section clip-reveal" id="wayfinding">
          <div className="content-wrap wayfinding-grid">
            <div className="wayfinding-map reveal-item"><img src="https://lh3.googleusercontent.com/aida-public/AB6AXuA05tfvHhyw8p_mjlfZoB8BnAFQcdhI2xyDkS_JJLffGqCuE5Xbq0q4Qox-TGQG20X4yy7fl34r_RNTVobGZ594uLADSNmNcv9zUehNaDeSzabt3rsMeB9LCPjYWMFBxa37KaYcZiZmDblhD8SH7PWBncxxGP1F1fqPYrVzs4IiuMyAhkLqCpTQPgJskM8T4UpQeb9Q_ZfHWtwX3c176igxCfy8Yn48DXu8dQDNFyUv54DdcjCTx7pL_omrzVWlEo0tt0uGROtng-L1" alt="Map interface" /></div>
            <div className="wayfinding-copy reveal-item"><p className="section-kicker">WAYFINDING 1.0</p><h2 className="section-title motion-blur text-skew">INTERACTIVE NAVIGATION</h2><p className="motion-blur">Never lose your way again. Kinetic's spatial engine provides indoor positioning with centimeter-level precision.</p>
              <ul><li><span>01</span><div><h5>Spatial Awareness</h5><p>AR-powered overlays on your smartphone screen.</p></div></li><li><span>02</span><div><h5>Dynamic Routing</h5><p>Avoid heavy traffic zones with real-time re-routing.</p></div></li></ul>
            </div>
          </div>
        </section>

        <section className="concessions reveal-section clip-reveal" id="concessions">
          <div className="content-wrap concessions-grid">
            <div className="concessions-copy reveal-item"><h2 className="section-title motion-blur text-skew">SEAMLESS CONCESSIONS</h2><p className="motion-blur">Skip the line, not the show. Order premium dining and merchandise via the Kinetic app.</p>
              <div className="stats-grid"><article><strong>90s</strong><span>AVG PICKUP TIME</span></article><article><strong>100%</strong><span>CASHLESS SYNC</span></article></div>
            </div>
            <div className="concessions-media reveal-item">
              <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuCrg8BazB9NfHIJ8FKWmxLJvgCz0aDGWRcWBfvjw4THLyUaniK-lMNBjOMeeRyuWJUFFh_4shnTraQaXl2ShWoKOR7Wo5OvoMIZ3vZePLxofPAVSF_GqmecBAInH0XwPaPOi_T2q2XaNpNJrI5AuR1ebmDVsizJSmhv1hSwSDYsGGFOJWI5u1Nx_zs6fhI8_xau0tVqPWFA-7X6ET8JLhAiWZuEvtSlQi85V8BZLabO91IriOfdXK_lTU6sxvRSLFeR83P6PrtcZOZL" alt="Luxury food" />
              <img src="https://lh3.googleusercontent.com/aida-public/AB6AXuAz0488Qpo-KoO_GRG3ZBGudw2o1Np7I3MYArbLZ00CNgonwW2UmWIzrMpRsRWPjie2x1wiu_0E8vVWd-fHSufQDy1qlk-Nziu8gkoqSe88gneWfRXE8E78xWSGWs7G9bxXaxrHZUvDv6iXyzTwj5wODvjTWO1qCRtxv5PawxBcO6LtftzpPqiH4Q4b_aFqHtbJVQwnqgRWbxeaCPKxrstdx_tONwkPb_fQ_RzAUEIRzFR6conHANlDh6GnPh4ZvbCFd9dGWRAGWqir" alt="Modern bar" />
            </div>
          </div>
        </section>

        <section className="cta reveal-section"><div className="content-wrap cta-inner reveal-item"><h2 className="cta-title motion-blur text-skew">READY FOR THE NEXT LEVEL?</h2><p className="motion-blur">Join the 50,000+ elite members already experiencing the kinetic evolution of entertainment.</p><div className="cta-actions"><button type="button" className="nav-primary-btn cta-btn" onClick={addRipple}>Join the Experience</button><button type="button" className="cta-ghost-btn">View Venues</button></div></div></section>
      </main>

      {signInOpen && (
        <div className="signin-page" role="dialog" aria-modal="true" aria-label="Sign in">
          <div className="signin-bg signin-bg-a" aria-hidden="true" />
          <div className="signin-bg signin-bg-b" aria-hidden="true" />

          <section className="signin-shell">
            <button
              type="button"
              className="signin-page-close signin-anim"
              onClick={() => setSignInOpen(false)}
              aria-label="Close sign in dialog"
            >
              BACK TO EXPERIENCE
            </button>

            <header className="signin-head signin-anim">
              <h3>KINETIC</h3>
              <p>HIGH PERFORMANCE ARENA ACCESS</p>
            </header>

            <section className="signin-panel">
              <form className="signin-form" onSubmit={handleSignInSubmit}>
                <label className="signin-label signin-anim" htmlFor="signin-email">EMAIL ADDRESS</label>
                <input
                  className={`signin-input signin-anim${signInTouched.email && signInErrors.email ? ' signin-input-error' : ''}`}
                  id="signin-email"
                  type="email"
                  placeholder="architect@kinetic.com"
                  value={signInEmail}
                  onChange={(event) => {
                    setSignInEmail(event.target.value)
                    if (signInTouched.email) {
                      setSignInErrors((previous) => ({
                        ...previous,
                        email: validateEmail(event.target.value),
                      }))
                    }
                  }}
                  onBlur={() => {
                    setSignInTouched((previous) => ({ ...previous, email: true }))
                    setSignInErrors((previous) => ({
                      ...previous,
                      email: validateEmail(signInEmail),
                    }))
                  }}
                />
                {signInTouched.email && signInErrors.email && (
                  <p className="signin-error signin-anim">{signInErrors.email}</p>
                )}

                <div className="signin-row signin-anim">
                  <label className="signin-label" htmlFor="signin-password">PASSWORD</label>
                  <button type="button" className="signin-link">FORGOT PASSWORD?</button>
                </div>
                <input
                  className={`signin-input signin-anim${signInTouched.password && signInErrors.password ? ' signin-input-error' : ''}`}
                  id="signin-password"
                  type="password"
                  placeholder="••••••••"
                  value={signInPassword}
                  onChange={(event) => {
                    setSignInPassword(event.target.value)
                    if (signInTouched.password) {
                      setSignInErrors((previous) => ({
                        ...previous,
                        password: validatePassword(event.target.value),
                      }))
                    }
                  }}
                  onBlur={() => {
                    setSignInTouched((previous) => ({ ...previous, password: true }))
                    setSignInErrors((previous) => ({
                      ...previous,
                      password: validatePassword(signInPassword),
                    }))
                  }}
                />
                {signInTouched.password && signInErrors.password && (
                  <p className="signin-error signin-anim">{signInErrors.password}</p>
                )}

                <button
                  type="submit"
                  className={`signin-submit signin-anim${signInSubmitting ? ' is-loading' : ''}${signInSuccess ? ' is-success' : ''}`}
                  onClick={addRipple}
                  disabled={signInSubmitting}
                >
                  {signInSubmitting ? 'SIGNING IN' : signInSuccess ? 'ACCESS GRANTED' : 'SIGN IN'}
                </button>

                {signInErrors.form && (
                  <p className={`signin-status signin-anim${signInSuccess ? ' is-success' : ''}`}>{signInErrors.form}</p>
                )}

                <div className="signin-divider signin-anim">
                  <span>EXTERNAL AUTH</span>
                </div>

                <div className="signin-external signin-anim">
                  <button type="button" className="signin-chip">GOOGLE</button>
                  <button type="button" className="signin-chip">APPLE ID</button>
                </div>

                <p className="signin-footnote signin-anim">
                  New to the arena? <button type="button" className="signin-link">Join Now</button>
                </p>
              </form>
            </section>

            <div className="signin-meta signin-anim">
              <span>LAT: 34.0522 N</span>
              <span>LON: 118.2437 W</span>
              <span>STATUS: SYSTEM NOMINAL</span>
            </div>
          </section>

          <footer className="signin-page-footer signin-anim">
            <div>KINETIC</div>
            <nav>
              <a href="#">PRIVACY</a>
              <a href="#">TERMS</a>
              <a href="#">COORDINATES</a>
              <a href="#">STATUS</a>
            </nav>
          </footer>
        </div>
      )}

      <footer className="footer" id="footer"><div className="content-wrap footer-inner"><div><h4>KINETIC ARCHITECT</h4><p>© 2026 KINETIC ARCHITECT. ALL RIGHTS RESERVED.</p></div><div className="footer-links"><a href="#">Privacy</a><a href="#">Terms</a><a href="#">Coordinates</a><a href="#">Status</a></div><div className="footer-icons"><span>◂</span><span>◉</span></div></div></footer>
    </div>
  )
}

export default App
