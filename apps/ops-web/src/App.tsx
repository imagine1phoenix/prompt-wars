import { useLayoutEffect, useRef } from 'react'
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

function App() {
  const pageRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const threeLayerRef = useRef<HTMLDivElement>(null)
  const splineCanvasRef = useRef<HTMLCanvasElement>(null)
  const spliceSeed = useRef<number>(String(splice).length % 11)

  useLayoutEffect(() => {
    if (!pageRef.current) {
      return
    }

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let lenis: Lenis | null = null
    let tick: ((time: number, deltaTime: number) => void) | null = null
    let updateScroll: (() => void) | null = null
    let barbaReady = false
    let resizeHandler: (() => void) | null = null
    let renderer: THREE.WebGLRenderer | null = null
    let scene: THREE.Scene | null = null
    let camera: THREE.PerspectiveCamera | null = null
    let particles: THREE.Points | null = null
    let splineApp: SplineApplication | null = null
    let heroMouseMoveHandler: ((event: MouseEvent) => void) | null = null
    let heroMouseLeaveHandler: (() => void) | null = null
    let heroContentMoveX: ((value: number) => void) | null = null
    let heroContentMoveY: ((value: number) => void) | null = null
    let heroImageMoveX: ((value: number) => void) | null = null
    let heroImageMoveY: ((value: number) => void) | null = null
    let renderThreeScene = true
    let blurVelocity = 0
    let lastBlurValue = 0

    const context = gsap.context(() => {
      if (!prefersReducedMotion) {
        barba.init({
          transitions: [
            {
              name: 'kinetic-fade',
              leave(data: { current: { container: Element } }) {
                return gsap.to(data.current.container, {
                  opacity: 0,
                  duration: 0.24,
                  ease: 'power1.out',
                })
              },
              enter(data: { next: { container: Element } }) {
                return gsap.fromTo(
                  data.next.container,
                  { opacity: 0, y: 12 },
                  {
                    opacity: 1,
                    y: 0,
                    duration: 0.34,
                    ease: 'power2.out',
                  },
                )
              },
            },
          ],
          prevent: ({ el }: { el: Element | null }) => {
            const href = el?.getAttribute('href') || ''
            return href.startsWith('#')
          },
        })

        barba.hooks.after(() => {
          ScrollTrigger.refresh()
        })
        barbaReady = true

        lenis = new Lenis({
          duration: 1.02,
          lerp: 0.09,
          smoothWheel: true,
          syncTouch: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.05,
        })
        lenisRef.current = lenis
        pageRef.current?.style.setProperty('--motion-blur', '0px')

        if (threeLayerRef.current) {
          scene = new THREE.Scene()
          camera = new THREE.PerspectiveCamera(58, 1, 0.1, 100)
          camera.position.z = 6

          renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
          renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
          renderer.setSize(
            threeLayerRef.current.clientWidth,
            threeLayerRef.current.clientHeight,
          )
          threeLayerRef.current.appendChild(renderer.domElement)

          const count = 520
          const positions = new Float32Array(count * 3)
          for (let index = 0; index < count; index += 1) {
            const i3 = index * 3
            positions[i3] = (Math.random() - 0.5) * 16
            positions[i3 + 1] = (Math.random() - 0.5) * 8
            positions[i3 + 2] = (Math.random() - 0.5) * 8
          }

          const geometry = new THREE.BufferGeometry()
          geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

          const material = new THREE.PointsMaterial({
            color: '#fb8398',
            size: 0.03,
            transparent: true,
            opacity: 0.52,
            sizeAttenuation: true,
          })

          particles = new THREE.Points(geometry, material)
          scene.add(particles)

          resizeHandler = () => {
            if (!threeLayerRef.current || !camera || !renderer) {
              return
            }

            const width = threeLayerRef.current.clientWidth
            const height = threeLayerRef.current.clientHeight
            camera.aspect = width / height
            camera.updateProjectionMatrix()
            renderer.setSize(width, height)
          }

          window.addEventListener('resize', resizeHandler)

          ScrollTrigger.create({
            trigger: '.hero',
            start: 'top bottom',
            end: 'bottom top',
            onToggle: (self) => {
              renderThreeScene = self.isActive
            },
          })
        }

        if (splineCanvasRef.current) {
          splineApp = new SplineApplication(splineCanvasRef.current)
          splineApp
            .load('https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode')
            .then(() => {
              gsap.to('.spline-canvas', {
                autoAlpha: 0,
                duration: 0.35,
                ease: 'power1.out',
              })
            })
            .catch(() => {
              gsap.to('.spline-canvas', {
                autoAlpha: 0,
                duration: 0.2,
              })
            })
        }

        updateScroll = () => ScrollTrigger.update()
        lenis.on('scroll', updateScroll)

        tick = (time: number, deltaTime: number) => {
          lenis?.raf(time * 1000)

          blurVelocity *= 0.88
          if (blurVelocity < 0.03) {
            blurVelocity = 0
          }
          if (Math.abs(blurVelocity - lastBlurValue) > 0.05) {
            lastBlurValue = blurVelocity
            pageRef.current?.style.setProperty('--motion-blur', `${blurVelocity.toFixed(2)}px`)
          }

          if (renderThreeScene && particles && renderer && scene && camera) {
            particles.rotation.y += 0.00015 * deltaTime
            particles.rotation.x += 0.00008 * deltaTime
            renderer.render(scene, camera)
          }
        }

        gsap.ticker.add(tick)
        gsap.ticker.lagSmoothing(0)

        animate('.nav-links button', {
          opacity: [0, 1],
          translateY: [-6, 0],
          duration: 600,
          delay: (_element, index) => 180 + index * 80,
          ease: 'outExpo',
        })

        animate('.hero-metric strong', {
          opacity: [0, 1],
          scale: [0.86, 1],
          translateY: [12, 0],
          duration: 740,
          delay: (_element, index) => 540 + index * 140 + spliceSeed.current * 3,
          ease: 'outBack',
        })

        animate('.intel-icon', {
          translateY: [0, -7],
          duration: 1400,
          delay: (_element, index) => index * 160,
          loop: true,
          alternate: true,
          ease: 'inOutSine',
        })

        const timeline = gsap.timeline({
          defaults: { ease: 'power3.out' },
        })

        timeline
          .from('.top-nav', {
            y: -20,
            opacity: 0,
            duration: 0.55,
          })
          .from(
            '.hero-eyebrow, .hero-copy, .hero-actions',
            {
              y: 26,
              opacity: 0,
              duration: 0.65,
              stagger: 0.08,
            },
            '-=0.2',
          )
          .from(
            '.hero-title-line',
            {
              y: 52,
              opacity: 0,
              stagger: 0.12,
              duration: 0.66,
            },
            '-=0.4',
          )
          .from(
            '.hero-metric',
            {
              y: 12,
              opacity: 0,
              stagger: 0.08,
              duration: 0.45,
            },
            '-=0.38',
          )

        gsap.to('.hero-image', {
          scale: 1.08,
          yPercent: 6,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })

        if (window.innerWidth > 900) {
          gsap.to('.hero-title', {
            yPercent: -6,
            ease: 'none',
            scrollTrigger: {
              trigger: '.hero',
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          })
        }

        gsap.to('.top-nav', {
          backgroundColor: 'rgba(19, 19, 19, 0.92)',
          borderBottomColor: 'rgba(229, 226, 225, 0.12)',
          duration: 0.22,
          ease: 'power1.out',
          scrollTrigger: {
            trigger: '.hero',
            start: 'top -20',
            end: 'top -24',
            toggleActions: 'play none none reverse',
          },
        })

        gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((section) => {
          const items = section.querySelectorAll('.reveal-item')
          if (!items.length) {
            return
          }

          gsap.from(items, {
            y: 34,
            opacity: 0,
            duration: 0.7,
            ease: 'power2.out',
            stagger: 0.09,
            scrollTrigger: {
              trigger: section,
              start: 'top 80%',
            },
          })
        })

        gsap.to('.wayfinding-map img', {
          yPercent: -7,
          ease: 'none',
          scrollTrigger: {
            trigger: '.wayfinding',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        })

        gsap.to('.concessions-media img:first-child', {
          yPercent: -9,
          ease: 'none',
          scrollTrigger: {
            trigger: '.concessions',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        })

        gsap.to('.concessions-media img:last-child', {
          yPercent: 7,
          ease: 'none',
          scrollTrigger: {
            trigger: '.concessions',
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        })

        gsap.to('.three-layer', {
          opacity: 0.22,
          scrollTrigger: {
            trigger: '.hero',
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })

        gsap.to('.hero-orb-a', {
          x: 90,
          y: -58,
          scale: 1.18,
          duration: 8.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        gsap.to('.hero-orb-b', {
          x: -74,
          y: 62,
          scale: 0.86,
          duration: 9.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        })

        if (window.innerWidth > 1360) {
          const intelligenceTimeline = gsap.timeline({
            scrollTrigger: {
              trigger: '.intelligence',
              start: 'top top+=86',
              end: '+=95%',
              scrub: true,
              pin: true,
              anticipatePin: 1,
            },
          })

          intelligenceTimeline
            .to('.intelligence .section-title', { yPercent: -18, opacity: 0.44 }, 0)
            .to('.intel-main-card', { yPercent: -12, rotateX: 4 }, 0)
            .to('.intel-side-cards', { yPercent: 16 }, 0)

          const concessionsTimeline = gsap.timeline({
            scrollTrigger: {
              trigger: '.concessions',
              start: 'top 86%',
              end: 'bottom top',
              scrub: true,
            },
          })

          concessionsTimeline
            .to('.concessions .section-title', { yPercent: -22, opacity: 0.45 }, 0)
            .to('.concessions-media img:first-child', { yPercent: -18, scale: 1.05 }, 0)
            .to('.concessions-media img:last-child', { yPercent: 18, scale: 1.05 }, 0)
        }

        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            const velocityBlur = Math.min(1.85, Math.abs(self.getVelocity()) / 3200)
            blurVelocity = Math.max(blurVelocity, velocityBlur)
          },
        })

        gsap.to('.marquee-track', {
          xPercent: -50,
          duration: 26,
          repeat: -1,
          ease: 'none',
        })

        const magneticButtons = gsap.utils.toArray<HTMLButtonElement>(
          '.nav-primary-btn, .cta-ghost-btn',
        )

        magneticButtons.forEach((button) => {
          const moveX = gsap.quickTo(button, 'x', {
            duration: 0.34,
            ease: 'power3.out',
          })
          const moveY = gsap.quickTo(button, 'y', {
            duration: 0.34,
            ease: 'power3.out',
          })

          const onMove = (event: MouseEvent) => {
            const rect = button.getBoundingClientRect()
            const x = event.clientX - rect.left - rect.width / 2
            const y = event.clientY - rect.top - rect.height / 2
            moveX(x * 0.13)
            moveY(y * 0.16)
          }

          const onLeave = () => {
            moveX(0)
            moveY(0)
          }

          button.addEventListener('mousemove', onMove)
          button.addEventListener('mouseleave', onLeave)

          ScrollTrigger.create({
            trigger: button,
            start: 'top bottom',
            end: 'bottom top',
            onKill: () => {
              button.removeEventListener('mousemove', onMove)
              button.removeEventListener('mouseleave', onLeave)
            },
          })
        })

        const heroElement = pageRef.current?.querySelector<HTMLElement>('.hero')
        if (heroElement) {
          heroContentMoveX = gsap.quickTo('.hero-content', 'x', {
            duration: 0.34,
            ease: 'power3.out',
          })
          heroContentMoveY = gsap.quickTo('.hero-content', 'y', {
            duration: 0.34,
            ease: 'power3.out',
          })
          heroImageMoveX = gsap.quickTo('.hero-image', 'x', {
            duration: 0.46,
            ease: 'power3.out',
          })
          heroImageMoveY = gsap.quickTo('.hero-image', 'y', {
            duration: 0.46,
            ease: 'power3.out',
          })

          heroMouseMoveHandler = (event: MouseEvent) => {
            const rect = heroElement.getBoundingClientRect()
            const x = (event.clientX - rect.left) / rect.width - 0.5
            const y = (event.clientY - rect.top) / rect.height - 0.5

            heroContentMoveX?.(x * 16)
            heroContentMoveY?.(y * 10)
            heroImageMoveX?.(x * -20)
            heroImageMoveY?.(y * -12)
          }

          heroMouseLeaveHandler = () => {
            heroContentMoveX?.(0)
            heroContentMoveY?.(0)
            heroImageMoveX?.(0)
            heroImageMoveY?.(0)
          }

          heroElement.addEventListener('mousemove', heroMouseMoveHandler)
          heroElement.addEventListener('mouseleave', heroMouseLeaveHandler)
        }

        gsap.fromTo(
          '.cta-inner',
          {
            y: 56,
            opacity: 0.35,
            scale: 0.92,
          },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: '.cta',
              start: 'top 88%',
              end: 'top 28%',
              scrub: true,
            },
          },
        )

        gsap.from('.footer-inner', {
          y: 42,
          opacity: 0,
          duration: 0.7,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.footer',
            start: 'top 88%',
          },
        })
      }

      if (progressRef.current) {
        gsap.set(progressRef.current, {
          scaleX: 0,
          transformOrigin: 'left center',
        })

        const setScaleX = gsap.quickSetter(progressRef.current, 'scaleX')

        ScrollTrigger.create({
          start: 0,
          end: 'max',
          onUpdate: (self) => {
            setScaleX(self.progress)
          },
        })
      }
    }, pageRef)

    return () => {
      if (tick) {
        gsap.ticker.remove(tick)
      }
      if (lenis && updateScroll) {
        lenis.off('scroll', updateScroll)
      }
      const heroElement = pageRef.current?.querySelector<HTMLElement>('.hero')
      if (heroElement && heroMouseMoveHandler) {
        heroElement.removeEventListener('mousemove', heroMouseMoveHandler)
      }
      if (heroElement && heroMouseLeaveHandler) {
        heroElement.removeEventListener('mouseleave', heroMouseLeaveHandler)
      }
      if (resizeHandler) {
        window.removeEventListener('resize', resizeHandler)
      }
      if (lenis) {
        lenis.destroy()
      }
      if (particles) {
        ;(particles.geometry as THREE.BufferGeometry).dispose()
        ;(particles.material as THREE.Material).dispose()
      }
      if (renderer) {
        renderer.dispose()
      }
      if (threeLayerRef.current && renderer?.domElement) {
        threeLayerRef.current.removeChild(renderer.domElement)
      }
      if (splineApp && typeof (splineApp as { dispose?: () => void }).dispose === 'function') {
        ;(splineApp as { dispose: () => void }).dispose()
      }
      if (barbaReady) {
        barba.destroy()
      }
      lenisRef.current = null
      context.revert()
    }
  }, [])

  const jumpTo = (selector: string) => {
    const target = document.querySelector<HTMLElement>(selector)
    if (!target) {
      return
    }

    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -60 })
      return
    }

    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="landing" ref={pageRef} data-barba="wrapper">
      <div className="scroll-progress" aria-hidden="true">
        <div ref={progressRef} className="scroll-progress-value" />
      </div>

      <nav className="top-nav">
        <div className="top-nav-inner content-wrap">
          <div className="brand">KINETIC</div>
          <div className="nav-links">
            <button type="button" onClick={() => jumpTo('#wayfinding')}>Venues</button>
            <button type="button" onClick={() => jumpTo('#intelligence')}>Performance</button>
            <button type="button" onClick={() => jumpTo('#concessions')}>Events</button>
            <button type="button" onClick={() => jumpTo('#footer')}>Support</button>
          </div>
          <div className="nav-actions">
            <button type="button" className="nav-secondary-btn">
              Sign In
            </button>
            <button type="button" className="nav-primary-btn">
              Join Now
            </button>
          </div>
        </div>
      </nav>

      <main className="landing-main" data-barba="container" data-barba-namespace="home">
        <section className="hero reveal-section">
          <div className="three-layer" ref={threeLayerRef} aria-hidden="true" />
          <canvas className="spline-canvas" ref={splineCanvasRef} aria-hidden="true" />
          <div className="hero-orb hero-orb-a" aria-hidden="true" />
          <div className="hero-orb hero-orb-b" aria-hidden="true" />
          <img
            className="hero-image"
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuDqqMY9KFldHVbASMgGkQVXadw7iQcoSNDyze-3ZMqf2aA0LtLsO4nAz59y_hrQN8rmzo7xt-jXh-K6cY2iQ9BLjTPOjO8rK6KSf8LhnYeaJmlfSPJI_svA4cs4qVuK7nNd2Zoalqhl2vSsNYU3BmUYjEy92M8meZlakaocYFbyw2AJnwYK6Qfg4XlPHkVnzDSz4ZBCn2UoidAfmVuvBEcCyGhv1uz3J0vsdKjej4HTGcmFw78aKO1WssrIFtMOiukfXBdRd48O07e7"
            alt="Arena interior"
          />
          <div className="hero-overlay" />

          <div className="content-wrap hero-content">
            <p className="hero-eyebrow reveal-item">NEXT GENERATION PLATFORM</p>
            <h1 className="hero-title">
              <span className="hero-title-line">THE FUTURE</span>
              <span className="hero-title-line">OF LIVE EVENTS</span>
            </h1>
            <div className="hero-actions reveal-item">
              <p className="hero-copy motion-blur">
                Experience venues that breathe. Kinetic Arena integrates
                high-velocity data and architectural motion to redefine how we
                witness the extraordinary.
              </p>
              <div className="hero-metrics">
                <div className="hero-metric">
                  <strong>2.4ms</strong>
                  <span>LATENCY SYNC</span>
                </div>
                <div className="metric-divider" />
                <div className="hero-metric">
                  <strong>8K</strong>
                  <span>VISUAL FEED</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="intelligence reveal-section" id="intelligence">
          <div className="content-wrap">
            <p className="section-kicker reveal-item">SYSTEM CORE</p>
            <h2 className="section-title reveal-item motion-blur">REAL-TIME INTELLIGENCE</h2>

            <div className="marquee reveal-item" aria-hidden="true">
              <div className="marquee-track">
                <span>Kinetic Flow</span>
                <span>Spatial AI</span>
                <span>Live Telemetry</span>
                <span>Predictive Routing</span>
                <span>Immersive Ops</span>
                <span>Phase Sync</span>
                <span>High Fidelity Data</span>
                <span>Kinetic Flow</span>
                <span>Spatial AI</span>
                <span>Live Telemetry</span>
              </div>
            </div>

            <div className="intelligence-grid">
              <article className="intel-main-card reveal-item">
                <p className="item-kicker">NEURAL NETWORK</p>
                <h3>Predictive Crowd Dynamics</h3>
                <p>
                  Our proprietary AI models crowd flow in real-time, optimizing
                  heatmaps and security response before bottlenecks occur.
                </p>
                <img
                  src="https://lh3.googleusercontent.com/aida-public/AB6AXuCxnLDPFCxY9geVWxdk9ZTPUoAg2v-dBDobZKPZSymxkKmH7JCkLNkk0Zg-0AHTxUOzUEd_FU6UfAB9ULWrTxDzpWyrUOyzFLUaUNjwUGjJxBsrTTLpGhCuiL3a35Va7zGc3vryhkXZ8Rkr27MkY0h25bWZLOolocjgz7WPX1iiKJAkPIdCLgeYajBC93oiX57M-JbtpFw9QSMwIBh7IB0Z98PEXnxjNAqWuteCaDdK9qmnC0zSDDI5F2B5I4VLogguj2BlRHIXjJHL"
                  alt="Data visualization"
                />
              </article>

              <div className="intel-side-cards reveal-item">
                <article className="intel-card">
                  <p className="intel-icon">⌁</p>
                  <h4>Biometric Entry</h4>
                  <p>
                    Zero-contact authentication using advanced thermal and facial
                    mapping protocols.
                  </p>
                </article>
                <article className="intel-card">
                  <p className="intel-icon">◈</p>
                  <h4>Live Multi-cam</h4>
                  <p>
                    Switch between 40+ spectator angles directly from your mobile
                    dashboard.
                  </p>
                </article>
              </div>
            </div>
          </div>
        </section>

        <section className="wayfinding reveal-section" id="wayfinding">
          <div className="content-wrap wayfinding-grid">
            <div className="wayfinding-map reveal-item">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuA05tfvHhyw8p_mjlfZoB8BnAFQcdhI2xyDkS_JJLffGqCuE5Xbq0q4Qox-TGQG20X4yy7fl34r_RNTVobGZ594uLADSNmNcv9zUehNaDeSzabt3rsMeB9LCPjYWMFBxa37KaYcZiZmDblhD8SH7PWBncxxGP1F1fqPYrVzs4IiuMyAhkLqCpTQPgJskM8T4UpQeb9Q_ZfHWtwX3c176igxCfy8Yn48DXu8dQDNFyUv54DdcjCTx7pL_omrzVWlEo0tt0uGROtng-L1"
                alt="Map interface"
              />
            </div>

            <div className="wayfinding-copy reveal-item">
              <p className="section-kicker">WAYFINDING 1.0</p>
              <h2 className="section-title motion-blur">INTERACTIVE NAVIGATION</h2>
              <p className="motion-blur">
                Never lose your way again. Kinetic's spatial engine provides indoor
                positioning with centimeter-level precision. Get turn-by-turn
                directions to your seat, the nearest lounge, or your party.
              </p>

              <ul>
                <li>
                  <span>01</span>
                  <div>
                    <h5>Spatial Awareness</h5>
                    <p>AR-powered overlays on your smartphone screen.</p>
                  </div>
                </li>
                <li>
                  <span>02</span>
                  <div>
                    <h5>Dynamic Routing</h5>
                    <p>Avoid heavy traffic zones with real-time re-routing.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="concessions reveal-section" id="concessions">
          <div className="content-wrap concessions-grid">
            <div className="concessions-copy reveal-item">
              <h2 className="section-title motion-blur">SEAMLESS CONCESSIONS</h2>
              <p className="motion-blur">
                Skip the line, not the show. Order premium dining and merchandise via
                the Kinetic app for express pickup or seat-side delivery.
              </p>
              <div className="stats-grid">
                <article>
                  <strong>90s</strong>
                  <span>AVG PICKUP TIME</span>
                </article>
                <article>
                  <strong>100%</strong>
                  <span>CASHLESS SYNC</span>
                </article>
              </div>
            </div>

            <div className="concessions-media reveal-item">
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuCrg8BazB9NfHIJ8FKWmxLJvgCz0aDGWRcWBfvjw4THLyUaniK-lMNBjOMeeRyuWJUFFh_4shnTraQaXl2ShWoKOR7Wo5OvoMIZ3vZePLxofPAVSF_GqmecBAInH0XwPaPOi_T2q2XaNpNJrI5AuR1ebmDVsizJSmhv1hSwSDYsGGFOJWI5u1Nx_zs6fhI8_xau0tVqPWFA-7X6ET8JLhAiWZuEvtSlQi85V8BZLabO91IriOfdXK_lTU6sxvRSLFeR83P6PrtcZOZL"
                alt="Luxury food"
              />
              <img
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAz0488Qpo-KoO_GRG3ZBGudw2o1Np7I3MYArbLZ00CNgonwW2UmWIzrMpRsRWPjie2x1wiu_0E8vVWd-fHSufQDy1qlk-Nziu8gkoqSe88gneWfRXE8E78xWSGWs7G9bxXaxrHZUvDv6iXyzTwj5wODvjTWO1qCRtxv5PawxBcO6LtftzpPqiH4Q4b_aFqHtbJVQwnqgRWbxeaCPKxrstdx_tONwkPb_fQ_RzAUEIRzFR6conHANlDh6GnPh4ZvbCFd9dGWRAGWqir"
                alt="Modern bar"
              />
            </div>
          </div>
        </section>

        <section className="cta reveal-section">
          <div className="content-wrap cta-inner reveal-item">
            <h2 className="cta-title motion-blur">READY FOR THE NEXT LEVEL?</h2>
            <p className="motion-blur">
              Join the 50,000+ elite members already experiencing the kinetic
              evolution of entertainment.
            </p>
            <div className="cta-actions">
              <button type="button" className="nav-primary-btn cta-btn">
                Join the Experience
              </button>
              <button type="button" className="cta-ghost-btn">
                View Venues
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="footer" id="footer">
        <div className="content-wrap footer-inner">
          <div>
            <h4>KINETIC ARCHITECT</h4>
            <p>© 2026 KINETIC ARCHITECT. ALL RIGHTS RESERVED.</p>
          </div>
          <div className="footer-links">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
            <a href="#">Coordinates</a>
            <a href="#">Status</a>
          </div>
          <div className="footer-icons">
            <span>◂</span>
            <span>◉</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

export default App
