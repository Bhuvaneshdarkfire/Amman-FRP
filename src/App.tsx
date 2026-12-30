import { useCallback, useEffect, useRef, useState } from 'react'
import Scene from './components/three/ModelViewer'
import Dialog from './components/common/Dialog'
import GalleryManager from './components/admin/GalleryManager'
import {
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Award,
  MapPin,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Layers3,
  Menu,
  MessageCircle,
  MoveUpRight,
  Phone,
  ShieldCheck,
  X,
  Upload,
  Settings,
  Package,
  Images,
  FileText,
  LogOut,
  Box,
  Ruler,
} from 'lucide-react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { z } from 'zod'
import {
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore'
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage'
import { auth, db, firebaseConfigured, storage } from './services/firebase'
import { estimationSchema } from './utils/estimation'
import {
  areaInSquareMetres,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  type ProjectEnquiry,
} from './utils/whatsapp'
import { products as starterProducts } from './data'
import type { Product } from './types'

gsap.registerPlugin(ScrollTrigger)
const phone = '+91 93459 88469'
const whatsapp = 'https://wa.me/919345988469'
const directions = 'https://maps.app.goo.gl/AFGArUhq2oigvKQm8'
const foundedYear = 2000
const yearsInBusiness = new Date().getFullYear() - foundedYear
const addressLines = [
  '9/103, Dharmapuri Main Road,',
  'Near IOC Petrol Pump, Kamalapuram,',
  'Omalur, Salem District – 636309,',
  'Tamil Nadu, India',
]
const addressText = addressLines.join(' ')
const mapEmbed = `https://www.google.com/maps?q=${encodeURIComponent('9/103 Dharmapuri Main Road, Near IOC Petrol Pump, Kamalapuram, Omalur, Salem, Tamil Nadu 636309')}&output=embed`
const img = (id: string, width = 1300) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=85`
type ProductDoc = Product & {
  id: string
  published?: boolean
  displayOrder?: number
  coverMediaId?: string
  seoTitle?: string
  seoDescription?: string
}

function useCatalogue() {
  const fallback = starterProducts.map((p, i) => ({
    ...p,
    id: p.slug,
    published: true,
    displayOrder: i,
  }))
  return useQuery({
    queryKey: ['published-products'],
    enabled: Boolean(db),
    initialData: db ? undefined : fallback,
    refetchInterval: db ? 60000 : false,
    queryFn: async () => {
      if (!db) return fallback
      const firestore = db
      const snapshot = await getDocs(
        query(
          collection(firestore, 'products'),
          where('published', '==', true),
          orderBy('displayOrder'),
        ),
      )
      if (!snapshot.docs.length) return fallback
      return Promise.all(
        snapshot.docs.map(async (d) => {
          const item = d.data()
          let image = String(item.image || '/images/frp-roofing-study.svg')
          if (item.coverMediaId) {
            const media = await getDoc(
              doc(firestore, 'media', String(item.coverMediaId)),
            )
            if (media.exists())
              image = String(media.data().publicImageUrl ?? image)
          }
          return {
            id: d.id,
            ...item,
            name: String(item.name ?? ''),
            slug: String(item.slug ?? d.id),
            short_description: String(
              item.shortDescription ?? item.short_description ?? '',
            ),
            description: String(item.description ?? ''),
            features: Array.isArray(item.features) ? item.features : [],
            applications: Array.isArray(item.applications)
              ? item.applications
              : [],
            specifications: item.specifications ?? {},
            image,
            category: String(item.categoryName ?? item.categoryId ?? 'FRP'),
          } as ProductDoc
        }),
      )
    },
  })
}
function useProducts() { return useCatalogue().data ?? [] }

const workshopImages = [
  { name: 'FRP rectangular tank with lining', category: 'FRP Linings', src: '/images/gallery/frp-tank.jpeg' },
  { name: 'Decorative corrugated FRP roofing sheet', category: 'FRP Roofing Sheets', src: '/images/gallery/frp-corrugated-sheet.jpeg' },
  { name: 'Profiled FRP sheet with moulded frame opening', category: 'FRP Roofing Sheets', src: '/images/gallery/frp-sheet-frame.jpeg' },
]

function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Amman FRP Roofings home">
      <span className="brand-icon">
        <img src="/images/logo-192.jpg" alt="Amman FRP Roofings logo" width="58" height="58" />
      </span>
      <span className="brand-text">
        <b>AMMAN</b>
        <small>FRP ROOFINGS</small>
      </span>
    </Link>
  )
}

function Header() {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const products = useProducts()
  const loc = useLocation()
  useEffect(() => {
    setOpen(false)
  }, [loc.pathname])
  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="wide nav-inner">
        <Brand />
        <nav className="main-nav">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/about">About</NavLink>
          <div className="nav-products">
            <button>
              Products <ChevronDown size={13} />
            </button>
            <div className="nav-product-menu">
              {products.map((p) => (
                <Link key={p.slug} to={`/products/${p.slug}`}>
                  <img src={p.image} alt="" />
                  <span>
                    <b>{p.name}</b>
                    <small>
                      Discover product <ArrowRight size={12} />
                    </small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
          <NavLink to="/applications">Applications</NavLink>
          <NavLink to="/gallery">Gallery</NavLink>
          <NavLink to="/contact">Contact</NavLink>
        </nav>
        <a className="nav-phone" href="tel:+919345988469" aria-label={`Call ${phone}`}>
          <Phone size={15} /> {phone}
        </a>
        <Link className="button button-teal nav-estimate" to="/estimation">
          Get estimation <ArrowRight size={15} />
        </Link>
        <button
          className="mobile-menu-button"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav
            className="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
          >
            {[
              ['/', 'Home'],
              ['/about', 'About'],
              ['/products', 'Products'],
              ['/applications', 'Applications'],
              ['/gallery', 'Gallery'],
              ['/contact', 'Contact'],
              ['/estimation', 'Get estimation'],
            ].map(([url, label]) => (
              <Link key={url} to={url}>
                {label}
                <ArrowRight size={15} />
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}

function SmoothScroll() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({ duration: 1.1, smoothWheel: true, anchors: { offset: -80 } })
    const update = (t: number) => lenis.raf(t * 1000)
    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)
    lenis.on('scroll', ScrollTrigger.update)
    return () => {
      gsap.ticker.remove(update)
      lenis.destroy()
    }
  }, [])
  return null
}

const story = [
  {
    id: 'sheet',
    label: '01 / THE MATERIAL',
    title: 'A profile shaped\nfor possibility.',
    body: 'Corrugated geometry. Composite construction. A versatile starting point for modern roofing applications.',
    mode: 'roof',
    callout: 'Corrugated profile',
  },
  {
    id: 'layers',
    label: '02 / INSIDE FRP',
    title: 'Layers working\nas one.',
    body: 'Explore a conceptual composite: glass-fibre reinforcement within a polymer resin matrix. Specific constructions vary by product.',
    mode: 'layers',
    callout: 'Fibre + resin matrix',
  },
  {
    id: 'light',
    label: '03 / DAYLIGHT',
    title: 'Let the daylight\nfind its way in.',
    body: 'Translucent variants may be suitable for applications where natural daylight is desired. Visualized light is illustrative, not a performance test.',
    mode: 'translucent',
    callout: 'Translucent options',
  },
  {
    id: 'space',
    label: '04 / IN APPLICATION',
    title: 'From material\nto architecture.',
    body: 'Explore FRP roofing in warehouse, commercial and other building contexts. Visualizations are illustrative.',
    mode: 'warehouse',
    callout: 'Industrial spaces',
  },
  {
    id: 'door',
    label: '05 / FRP DOORS',
    title: 'Made for the\neveryday.',
    body: 'Functional door options for spaces where moisture resistance and convenient maintenance matter. Finishes shown are illustrative.',
    mode: 'door',
    callout: 'FRP door systems',
  },
  {
    id: 'lining',
    label: '06 / FRP LININGS',
    title: 'Protection for\nselected surfaces.',
    body: 'Lining suitability depends on resin system, operating environment and confirmed technical specifications.',
    mode: 'lining',
    callout: 'Application-specific',
  },
]
function StoryExperience() {
  const [mode, setMode] = useState('roof')
  const [phase, setPhase] = useState(0)
  const wrap = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = wrap.current
    if (!root || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = gsap.context(() => {
      root
        .querySelectorAll<HTMLElement>('.story-copy')
        .forEach((el, i) =>
          ScrollTrigger.create({
            trigger: el,
            start: 'top 64%',
            end: 'bottom 36%',
            onEnter: () => setMode(story[i].mode),
            onEnterBack: () => setMode(story[i].mode),
            onUpdate: (self) => { if (self.isActive) { setMode(story[i].mode); setPhase(self.progress) } },
          }),
        )
      root
        .querySelectorAll<HTMLElement>('.story-copy')
        .forEach((el) =>
          gsap.fromTo(
            el,
            { opacity: 0.28, y: 35 },
            {
              opacity: 1,
              y: 0,
              duration: 0.5,
              scrollTrigger: {
                trigger: el,
                start: 'top 78%',
                end: 'top 48%',
                scrub: true,
              },
            },
          ),
        )
    }, root)
    return () => ctx.revert()
  }, [])
  return (
    <div className="story-experience" ref={wrap}>
      <div className="story-sticky">
        <div className="story-model">
          <Scene mode={mode} phase={phase} />
          <span className="model-tag">
            <i /> INTERACTIVE MATERIAL STUDY
          </span>
          <span className="model-index">AM / 01—06</span>
          <div className="model-callout">
            <span />
            {story.find((s) => s.mode === mode)?.callout}
          </div>
          <div className="model-dimensions">
            FRP / COMPOSITE
            <br />
            ILLUSTRATIVE MODEL
          </div>
        </div>
      </div>
      <div className="story-steps">
        {story.map((s, i) => (
          <section className="story-copy" key={s.id} id={s.id}>
            <span className="mono-label">{s.label}</span>
            <span className="story-count">
              0{i + 1} <i>—</i> 06
            </span>
            <h2>
              {s.title.split('\n').map((line, j) => (
                <span key={j}>
                  {line}
                  <br />
                </span>
              ))}
            </h2>
            <p>{s.body}</p>
            <div className="story-progress">
              <i style={{ width: `${((i + 1) / story.length) * 100}%` }} />
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

function Home() {
  const products = useProducts()
  return (
    <>
      <section className="hero-cinematic">
        <div className="hero-grain" />
        <div className="wide hero-content">
          <div className="hero-text">
            <span className="mono-label">
              <i /> FRP ROOFING SHEETS / DOORS / LININGS / TANKS
            </span>
            <h1>
              Engineered for
              <br />
              strength.{' '}
              <em>
                Built for
                <br />
                tomorrow.
              </em>
            </h1>
            <p>
              FRP roofing sheets, doors and protective lining solutions for
              modern residential, commercial and industrial spaces.
            </p>
            <div className="hero-links">
              <Link className="button button-teal" to="/products">
                Explore products <ArrowRight />
              </Link>
              <Link className="text-cta" to="/estimation">
                Get an estimation <MoveUpRight />
              </Link>
            </div>
            <div className="hero-details">
              <span>
                <Award />
                Since {foundedYear} · {yearsInBusiness}+ years
              </span>
              <span>
                <ShieldCheck />
                Thoughtful product guidance
              </span>
              <span>
                <Layers3 />
                Material-led solutions
              </span>
            </div>
          </div>
          <div className="hero-render">
            <Scene mode="roof" />
            <div className="hero-orbit-note">
              <span className="measure-line" />
              <b>CORRUGATED PROFILE</b>
              <small>PROCEDURAL STUDY · FRP</small>
            </div>
            <div className="hero-stamp">
              01
              <br />
              <span>AM / FRP</span>
            </div>
          </div>
        </div>
        <div className="hero-bottom wide">
          <span>01—06 / MATERIAL JOURNEY</span>
          <a href="#material-story">
            SCROLL TO EXPLORE <ArrowDown size={14} />
          </a>
          <span>PRODUCT STUDY / MATERIALS</span>
        </div>
      </section>
      <section className="brand-marquee">
        <div className="wide">
          <span>FRP SOLUTIONS FOR</span>
          <b>RESIDENTIAL</b>
          <i />
          <b>COMMERCIAL</b>
          <i />
          <b>INDUSTRIAL</b>
          <i />
          <b>INFRASTRUCTURE</b>
          <span className="marquee-tail">MATERIAL / APPLICATION / PURPOSE</span>
        </div>
      </section>
      <section id="material-story" className="story-intro">
        <div className="wide">
          <span className="mono-label">
            <i /> THE FRP MATERIAL JOURNEY
          </span>
          <h2>
            A closer look at
            <br />
            <em>composite possibility.</em>
          </h2>
          <p>
            Scroll through material, form and application—an interactive
            introduction to FRP, designed around real project conversations.
          </p>
        </div>
      </section>
      <StoryExperience />
      <section className="applications-showcase">
        <div className="wide">
          <div className="section-topline">
            <span className="mono-label">
              <i /> APPLICATIONS / 07
            </span>
            <span>SELECT AN ENVIRONMENT</span>
          </div>
          <h2>
            Designed around
            <br />
            <em>the space it serves.</em>
          </h2>
          <ApplicationExplorer />
        </div>
      </section>
      <section className="product-editorial">
        <div className="wide">
          <div className="section-topline">
            <span className="mono-label">
              <i /> PRODUCT FAMILIES
            </span>
            <Link to="/products">
              VIEW ALL PRODUCTS <ArrowRight />
            </Link>
          </div>
          <h2>
            Materials for a<br />
            <em>changing world.</em>
          </h2>
          <div className="editorial-list">
            {products.map((p, i) => (
              <Link
                className="editorial-product"
                to={`/products/${p.slug}`}
                key={p.slug}
              >
                <span className="editorial-num">0{i + 1}</span>
                <div className="editorial-image">
                  <img src={p.image} alt={p.name} loading="lazy" />
                  <span>
                    <ArrowUpRight />
                  </span>
                </div>
                <div className="editorial-name">
                  <small>FRP / {p.category.toUpperCase()}</small>
                  <h3>{p.name}</h3>
                  <p>{p.short_description}</p>
                </div>
                <ArrowRight className="editorial-arrow" />
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="gallery-editorial">
        <div className="wide gallery-edit-top">
          <div>
            <span className="mono-label">
              <i /> VISUAL INDEX / 01—04
            </span>
            <h2>
              Form. Function.
              <br />
              <em>FRP in focus.</em>
            </h2>
          </div>
          <p>
            Products from the Amman FRP workshop, alongside architectural
            references. Stock reference images are marked as architecture.
          </p>
        </div>
        <div className="gallery-horizontal">
          {[
            ...workshopImages.map((x) => ({ src: x.src, alt: x.name, tag: 'AMMAN WORKSHOP' })),
            { src: img('photo-1511818966892-d7d671e672a2'), alt: 'Illustrative architectural FRP application', tag: 'ARCHITECTURE' },
          ].map((x, i) => (
            <Link to="/gallery" className="gallery-slide" key={x.src}>
              <img src={x.src} alt={x.alt} loading="lazy" />
              <span>0{i + 1} / {x.tag}</span>
            </Link>
          ))}
        </div>
        <div className="wide gallery-more">
          <Link to="/gallery">
            Explore image gallery <ArrowRight />
          </Link>
        </div>
      </section>
      <section className="estimation-band">
        <div className="wide estimate-band-content">
          <div>
            <span className="mono-label">
              <i /> NEXT STEP / YOUR PROJECT
            </span>
            <h2>
              Your project.
              <br />
              <em>Our FRP solutions.</em>
            </h2>
            <p>
              Tell us what you’re planning. Connect directly with our team to
              discuss product options and request an estimation.
            </p>
            <Link className="button button-teal" to="/estimation">
              Get estimation on WhatsApp <ArrowRight />
            </Link>
            <span className="estimate-note">
              Opens WhatsApp with your enquiry prefilled. You choose whether to
              send.
            </span>
          </div>
          <div className="estimate-visual">
            <div className="estimate-grid" />
            <div className="estimate-visual-label">
              <Ruler /> PROJECT INPUT / 01
              <br />
              <span>AREA · APPLICATION · PRODUCT</span>
            </div>
            <Layers3 className="estimate-layer" />
          </div>
        </div>
      </section>
    </>
  )
}

function ApplicationExplorer() {
  const [active, setActive] = useState('Warehouse')
  const choices = [
    ['Warehouse', 'FRP Roofing Sheets'],
    ['Residential home', 'FRP Roofing Sheets'],
    ['Commercial building', 'FRP Roofing Sheets'],
    ['Industrial plant', 'FRP Linings'],
    ['Parking structure', 'FRP Roofing Sheets'],
    ['Bathrooms & offices', 'FRP Doors'],
  ]
  const activeProduct = choices.find(([name]) => name === active)?.[1] ?? 'FRP Roofing Sheets'
  return (
    <div className="application-explorer">
      <div className="application-scene">
        <Scene colorOptions mode={activeProduct === 'FRP Doors' ? 'door' : activeProduct === 'FRP Linings' ? 'lining' : 'warehouse'} />
        <div className="application-annotation">
          <span className="mono-label">SELECTED / {active.toUpperCase()}</span>
          <b>{activeProduct}</b>
          <Link
            to={`/products/${activeProduct.toLowerCase().replaceAll(' ', '-')}`}
          >
            Explore product <ArrowRight />
          </Link>
        </div>
      </div>
      <div
        className="application-selector"
        role="group"
        aria-label="Select an application"
      >
        {choices.map(([name], i) => (
          <button
            key={name}
            aria-pressed={active === name}
            className={active === name ? 'selected' : ''}
            onClick={() => setActive(name)}
          >
            <span>0{i + 1}</span>
            {name}
            <ChevronRight />
          </button>
        ))}
      </div>
    </div>
  )
}

function Estimation() {
  const [copied, setCopied] = useState(false)
  const [copyError, setCopyError] = useState('')
  const [preview, setPreview] = useState<ProjectEnquiry | null>(null)
  const [searchParams] = useSearchParams()
  const {
    register,
    watch,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<
    z.input<typeof estimationSchema>,
    unknown,
    z.output<typeof estimationSchema>
  >({
    resolver: zodResolver(estimationSchema),
    shouldUnregister: true,
    defaultValues: { product: 'FRP Roofing Sheets', unit: 'ft', quantity: 1 },
  })
  useEffect(() => {
    const requested = searchParams.get('product')
    if (
      requested === 'FRP Roofing Sheets' ||
      requested === 'FRP Doors' ||
      requested === 'FRP Linings'
    )
      setValue('product', requested)
  }, [searchParams, setValue])
  const product = watch('product')
  const unit = watch('unit') ?? 'ft'
  const length = Number(watch('length')) || 0
  const width = Number(watch('width')) || 0
  const quantity = Number(watch('quantity')) || 1
  const area =
    length && width ? areaInSquareMetres(length, width, quantity, unit) : 0
  const isRoof = product === 'FRP Roofing Sheets',
    isDoor = product === 'FRP Doors',
    isLining = product === 'FRP Linings'
  const onPreview = (data: z.output<typeof estimationSchema>) =>
    setPreview({
      ...data,
      product: data.product,
      area: isLining ? data.area : area || undefined,
    })
  async function copy() {
    if (!preview) return
    setCopyError('')
    const text = buildWhatsAppMessage(preview)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const input = document.createElement('textarea')
      input.value = text
      input.style.position = 'fixed'
      input.style.opacity = '0'
      document.body.appendChild(input)
      input.select()
      const success = document.execCommand('copy')
      input.remove()
      if (!success) { setCopyError('Copy is unavailable. Select the message above and copy it manually.'); return }
    }
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }
  return (
    <div className="estimate-page">
      <div className="wide estimate-heading">
        <span className="mono-label">
          <i /> ESTIMATION / WHATSAPP
        </span>
        <h1>
          Your project.
          <br />
          <em>Let’s work it out.</em>
        </h1>
        <p>
          Share the project basics, review your enquiry, then continue in
          WhatsApp to contact our team. No prices are calculated here.
        </p>
      </div>
      <div className="wide estimate-layout">
        <form className="estimate-form" onSubmit={handleSubmit(onPreview)}>
          <h2>01 / Your details</h2>
          <div className="estimate-fields">
            <Field label="Your name" error={errors.name?.message}>
              <input {...register('name')} placeholder="Name" />
            </Field>
            <Field label="Mobile number" error={errors.phone?.message}>
              <input
                {...register('phone')}
                inputMode="tel"
                placeholder="+91 98765 43210"
              />
            </Field>
            <Field
              label="Project location"
              error={errors.location?.message}
              full
            >
              <input
                {...register('location')}
                placeholder="City or project location"
              />
            </Field>
          </div>
          <h2>02 / Product requirements</h2>
          <div className="estimate-fields">
            <Field
              label="Product category"
              error={errors.product?.message}
              full
            >
              <select {...register('product')}>
                <option>FRP Roofing Sheets</option>
                <option>FRP Doors</option>
                <option>FRP Linings</option>
              </select>
            </Field>
            <Field label="Project type">
              <input
                {...register('projectType')}
                placeholder="Residential, commercial…"
              />
            </Field>
            <Field label="Quantity" error={errors.quantity?.message}>
              <input
                {...register('quantity')}
                type="number"
                min="1"
                placeholder="If known"
              />
            </Field>
            {(isRoof || isDoor) && (
              <>
                <Field label={isRoof ? 'Sheet length' : 'Door height'} error={errors.length?.message}>
                  <input
                    {...register('length')}
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Length"
                  />
                </Field>
                <Field label={isRoof ? 'Roof width' : 'Door width'} error={errors.width?.message}>
                  <input
                    {...register('width')}
                    type="number"
                    min="0"
                    step="any"
                    placeholder="Width"
                  />
                </Field>
                <Field label="Measurement unit">
                  <select {...register('unit')}>
                    <option value="ft">Feet</option>
                    <option value="m">Metres</option>
                    <option value="mm">Millimetres</option>
                  </select>
                </Field>
                {isDoor && (
                  <Field label="Preferred design / finish">
                    <input {...register('color')} placeholder="Optional" />
                  </Field>
                )}
              </>
            )}
            {isRoof && (
              <>
                <Field label="Roofing profile (if known)">
                  <input {...register('profile')} placeholder="Optional" />
                </Field>
                <Field label="Colour preference">
                  <input {...register('color')} placeholder="Optional" />
                </Field>
              </>
            )}
            {isLining && (
              <>
                <Field label="Surface or equipment">
                  <input
                    {...register('surfaceType')}
                    placeholder="Tank, floor, equipment…"
                  />
                </Field>
                <Field label="Approximate area">
                  <input
                    {...register('area')}
                    type="number"
                    min="0"
                    step="any"
                    placeholder="m², if known"
                  />
                </Field>
                <Field label="Intended application">
                  <input {...register('application')} placeholder="Optional" />
                </Field>
                <Field label="Operating environment">
                  <input {...register('environment')} placeholder="Optional" />
                </Field>
              </>
            )}
            <Field label="Additional requirements" full>
              <textarea
                {...register('requirements')}
                rows={4}
                maxLength={1500}
                placeholder="Anything else the team should know?"
              />
            </Field>
          </div>
          {(isRoof || isDoor) && area > 0 && (
            <div className="area-readout">
              <Ruler />
              <div>
                <small>APPROXIMATE CALCULATED AREA</small>
                <b>
                  {area.toFixed(2)} m²{' '}
                  <span>/ {(area * 10.7639).toFixed(1)} sq ft</span>
                </b>
                <p>
                  Excludes slope, overlaps, installation allowances and waste.
                  Use as an initial estimate only.
                </p>
              </div>
            </div>
          )}
          <button className="button button-teal estimate-review" type="submit">
            Review WhatsApp enquiry <ArrowRight />
          </button>
          <p className="privacy-note">
            Your form details are not saved to this website. They are only used
            to prepare a message for WhatsApp; you choose whether to send it.
          </p>
        </form>
        <aside className="estimate-aside">
          <div className="estimate-aside-image">
            <img
              src={img('photo-1511818966892-d7d671e672a2')}
              alt="Illustrative modern industrial architecture"
            />
            <span>FRP / MATERIAL STUDY</span>
          </div>
          <h3>
            Clear information.
            <br />
            <em>Direct conversation.</em>
          </h3>
          <p>
            When you continue, WhatsApp opens with your message prefilled.
            Review and send it yourself.
          </p>
          <div className="aside-points">
            <span>
              <Check />
              No on-site enquiry database
            </span>
            <span>
              <Check />
              No automatic message sending
            </span>
            <span>
              <Check />
              No unverified price estimate
            </span>
          </div>
        </aside>
      </div>
      {preview && (
        <Dialog label="Review WhatsApp enquiry" onClose={() => setPreview(null)}>
          <div className="review-dialog">
            <button
              className="dialog-close"
              onClick={() => setPreview(null)}
              aria-label="Close"
            >
              <X />
            </button>
            <span className="mono-label">
              <i /> REVIEW BEFORE CONTINUING
            </span>
            <h2 id="review-title">Your enquiry is ready.</h2>
            <pre>{buildWhatsAppMessage(preview)}</pre>
            {copyError && <p role="alert">{copyError}</p>}
            <p>
              WhatsApp will open with this message. It is not sent until you tap
              Send in WhatsApp.
            </p>
            <div>
              <button
                className="button button-outline"
                onClick={() => void copy()}
              >
                <Copy />
                {copied ? 'Copied' : 'Copy enquiry'}
              </button>
              <a
                className="button button-teal"
                href={buildWhatsAppUrl(preview)}
                target="_blank"
                rel="noreferrer"
                onClick={() => setPreview(null)}
              >
                Open WhatsApp <MoveUpRight />
              </a>
            </div>
          </div>
        </Dialog>
      )}
    </div>
  )
}
function Field({
  label,
  error,
  full,
  children,
}: {
  label: string
  error?: string
  full?: boolean
  children: React.ReactNode
}) {
  return (
    <label className={`estimate-field ${full ? 'field-full' : ''}`}>
      {label}
      {children}
      {error && <small role="alert">{error}</small>}
    </label>
  )
}

function ProductIndex() {
  const products = useProducts()
  return (
    <div className="page-shell wide">
      <span className="mono-label">
        <i /> PRODUCTS / MATERIAL INDEX
      </span>
      <h1>
        FRP products for
        <br />
        <em>better spaces.</em>
      </h1>
      <p className="page-lead">
        Explore roofing, doors and protective lining solutions. Product details
        and suitability depend on current specifications.
      </p>
      <div className="product-page-list">
        {products.map((p, i) => (
          <Link
            to={`/products/${p.slug}`}
            key={p.slug}
            className="product-page-row"
          >
            <span>0{i + 1}</span>
            <img src={p.image} alt={p.name} />
            <div>
              <small>FRP / {p.category}</small>
              <h2>{p.name}</h2>
              <p>{p.short_description}</p>
            </div>
            <ArrowRight />
          </Link>
        ))}
      </div>
    </div>
  )
}
function ProductDetail() {
  const { slug = '' } = useParams()
  const catalogue = useCatalogue()
  const p = catalogue.data?.find((x) => x.slug === slug)
  if (catalogue.isPending) return <div className="page-shell wide" role="status">Loading product…</div>
  if (catalogue.isError) return <div className="page-shell wide"><h1>Product unavailable</h1><p>We couldn’t load the catalogue.</p><button className="button button-teal" onClick={() => void catalogue.refetch()}>Try again</button></div>
  if (!p) return <NotFound />
  return (
    <div className="product-detail-page">
      <div className="detail-backdrop">
        <img src={p.image} alt="" />
        <div />
      </div>
      <div className="wide detail-hero-copy">
        <span className="mono-label">
          <i /> PRODUCT / {p.category}
        </span>
        <h1>{p.name}</h1>
        <p>{p.short_description}</p>
        <Link
          className="button button-teal"
          to={`/estimation?product=${encodeURIComponent(p.name)}`}
        >
          Get an estimation <ArrowRight />
        </Link>
      </div>
      <div className="wide detail-content">
        <div>
          <span className="mono-label">
            <i /> OVERVIEW
          </span>
          <h2>
            Built around
            <br />
            <em>your application.</em>
          </h2>
          <p>{p.description}</p>
          <p>
            Confirm available profiles, finishes, dimensions and technical
            suitability with our team. Unverified specifications are not
            displayed.
          </p>
        </div>
        <div>
          <h3>Product characteristics</h3>
          {p.features.map((f, i) => (
            <div className="detail-feature" key={f}>
              <span>0{i + 1}</span>
              {f}
              <ChevronRight />
            </div>
          ))}
          <h3>Potential applications</h3>
          <div className="detail-tags">
            {p.applications.map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
        </div>
      </div>
      <section className="wide product-model-section" aria-label="Interactive product visualization">
        <Scene colorOptions mode={p.slug.includes('door') ? 'door' : p.slug.includes('lining') ? 'lining' : 'roof'} />
      </section>
      <section className="detail-cta wide">
        <span className="mono-label">
          <i /> PROJECT / ESTIMATION
        </span>
        <h2>
          Let’s discuss the
          <br />
          <em>right product option.</em>
        </h2>
        <Link
          to={`/estimation?product=${encodeURIComponent(p.name)}`}
          className="button button-teal"
        >
          Request an estimation <ArrowRight />
        </Link>
      </section>
    </div>
  )
}

function About() {
  return (
    <div className="page-shell wide">
      <span className="mono-label">
        <i /> ABOUT / SINCE {foundedYear}
      </span>
      <h1>
        Building better spaces
        <br />
        <em>through material innovation.</em>
      </h1>
      <div className="about-editorial">
        <img
          src={img('photo-1497366754035-f200968a6e72')}
          alt="Illustrative contemporary building interior"
        />
        <div>
          <h2>
            Practical solutions.
            <br />
            <em>Customer-focused service.</em>
          </h2>
          <p>
            Since {foundedYear}, Amman FRP Roofings has been manufacturing FRP
            products from our unit in Kamalapuram, Omalur (Salem District).
            With {yearsInBusiness}+ years of experience, we focus on practical FRP roofing sheets,
            doors and lining solutions for residential, commercial and
            industrial requirements. Our approach emphasizes suitable product
            solutions, functional design and customer-focused service.
          </p>
          <div className="about-pair">
            <div>
              <small>01 / OUR VISION</small>
              <p>Thoughtful FRP solutions for better spaces.</p>
            </div>
            <div>
              <small>02 / OUR MISSION</small>
              <p>Clear product conversations and responsive support.</p>
            </div>
            <div>
              <small>03 / EXPERIENCE</small>
              <p>Trusted FRP manufacturing since {foundedYear}.</p>
            </div>
          </div>
          <Link className="text-cta" to="/contact">
            Talk with our team <ArrowRight />
          </Link>
        </div>
      </div>
    </div>
  )
}
function Applications() {
  const [active, setActive] = useState('Warehouses')
  const lining = active === 'Water storage' || active === 'Process facilities'
  const list = [
    'Warehouses',
    'Industrial buildings',
    'Residential buildings',
    'Commercial spaces',
    'Agricultural structures',
    'Water storage',
    'Parking structures',
    'Process facilities',
  ]
  return (
    <div className="page-shell wide">
      <span className="mono-label">
        <i /> APPLICATIONS / EXPLORER
      </span>
      <h1>
        One material.
        <br />
        <em>Many environments.</em>
      </h1>
      <p className="page-lead">
        Explore potential applications. Select a space to see relevant product
        categories. Visuals are illustrative—not completed client projects.
      </p>
      <div className="app-page-layout">
        <div className="application-tabs">
          {list.map((x, i) => (
            <button
              className={active === x ? 'active' : ''}
              aria-pressed={active === x}
              key={x}
              onClick={() => setActive(x)}
            >
              <span>0{i + 1}</span>
              {x}
              <ArrowRight />
            </button>
          ))}
        </div>
        <div className="app-page-visual">
          <Scene mode={lining ? 'lining' : 'warehouse'} />
          <div>
            <span className="mono-label">SELECTED / APPLICATION STUDY</span>
            <h2>{active}</h2>
            <p>
              Potential FRP applications depend on project needs and product
              specifications.
            </p>
            <div className="detail-tags">
              {starterProducts.map((p) => (
                <Link key={p.slug} to={`/products/${p.slug}`}>
                  {p.name} <ArrowRight />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
function Gallery() {
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState<number | null>(null)
  const [images, setImages] = useState<
    { name: string; category: string; src: string }[]
  >([
    ...workshopImages,
    ...starterProducts.map((p) => ({
      name: p.name,
      category: p.name,
      src: p.image,
    })),
    {
      name: 'Modern architectural space',
      category: 'Projects',
      src: img('photo-1497366754035-f200968a6e72'),
    },
    {
      name: 'Industrial roof study',
      category: 'Projects',
      src: img('photo-1511818966892-d7d671e672a2'),
    },
    {
      name: 'Surface and material',
      category: 'Projects',
      src: img('photo-1581092921461-eab62e97a780'),
    },
  ])
  useEffect(() => {
    if (!db) return
    setImages(workshopImages)
    const firestore = db
    let live = true
    void getDocs(
      query(
        collection(firestore, 'gallery'),
        where('published', '==', true),
        orderBy('displayOrder'),
        limit(60),
      ),
    )
      .then(async (snapshot) => {
        const result = await Promise.all(
          snapshot.docs.map(async (g) => {
            const item = g.data()
            const mediaId = String(item.mediaId ?? '')
            if (!mediaId) return null
            const media = await getDoc(doc(firestore, 'media', mediaId))
            if (!media.exists()) return null
            const d = media.data()
            return {
              name: String(item.caption || d.title || 'FRP image'),
              category: String(d.category || 'Projects'),
              src: String(d.publicImageUrl || ''),
            }
          }),
        )
        if (live)
          setImages([
            ...workshopImages,
            ...result.filter(
              (x): x is { name: string; category: string; src: string } =>
                Boolean(x && x.src),
            ),
          ])
      })
      .catch((e) => {
        console.warn('Gallery content unavailable.', e)
        if (live) setImages(workshopImages)
      })
    return () => {
      live = false
    }
  }, [])
  const categories = [
    'All',
    'FRP Roofing Sheets',
    'FRP Doors',
    'FRP Linings',
    'Projects',
  ]
  const shown = images.filter((x) => filter === 'All' || x.category === filter)
  return (
    <div className="page-shell wide">
      <span className="mono-label">
        <i /> VISUAL INDEX / GALLERY
      </span>
      <h1>
        Materials in
        <br />
        <em>their element.</em>
      </h1>
      <p className="page-lead">
        Products made in the Amman FRP workshop, plus illustrative
        architectural references. Stock visuals are not represented as Amman
        FRP Roofing projects.
      </p>
      <div className="gallery-filters">
        {categories.map((c) => (
          <button
            className={filter === c ? 'active' : ''}
            onClick={() => { setSelected(null); setFilter(c) }}
            aria-pressed={filter === c}
            key={c}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="gallery-masonry">
        {shown.map((x, i) => (
          <figure key={`${x.src}-${i}`}>
            <button className="gallery-open" aria-label={`View ${x.name}`} onClick={() => setSelected(i)}><img src={x.src} alt={x.name} loading="lazy" /></button>
            <figcaption>
              <span>
                0{i + 1} / {x.category.toUpperCase()}
              </span>
              <b>{x.name}</b>
            </figcaption>
          </figure>
        ))}
      </div>
      {selected !== null && shown[selected] && <Dialog label="Gallery image preview" onClose={() => setSelected(null)}>
        <div className="gallery-preview">
          <button className="dialog-close" aria-label="Close image" onClick={() => setSelected(null)}><X /></button>
          <img src={shown[selected].src} alt={shown[selected].name} />
          <p>{shown[selected].name}</p>
          <div><button className="button button-outline" onClick={() => setSelected((selected - 1 + shown.length) % shown.length)}>Previous</button><button className="button button-teal" onClick={() => setSelected((selected + 1) % shown.length)}>Next</button></div>
        </div>
      </Dialog>}
    </div>
  )
}
function Contact() {
  return (
    <div className="page-shell wide">
      <span className="mono-label">
        <i /> CONTACT / START A CONVERSATION
      </span>
      <h1>
        Talk with our
        <br />
        <em>FRP team.</em>
      </h1>
      <p className="page-lead">
        Call, open WhatsApp or request a product estimation directly in chat.
      </p>
      <div className="contact-editorial">
        <a href="tel:+919345988469">
          <Phone />
          <small>CALL OUR TEAM</small>
          <b>{phone}</b>
          <ArrowRight />
        </a>
        <a href={whatsapp} target="_blank" rel="noreferrer">
          <MessageCircle />
          <small>WHATSAPP</small>
          <b>Open business chat</b>
          <ArrowRight />
        </a>
        <a href={directions} target="_blank" rel="noreferrer">
          <MoveUpRight />
          <small>DIRECTIONS</small>
          <b>Google Maps</b>
          <ArrowRight />
        </a>
      </div>
      <div className="map-fallback location-block">
        <div>
          <span className="mono-label">
            <i /> LOCATION / FACTORY
          </span>
          <h2>Visit our unit.</h2>
          <address>
            <MapPin />
            <span>
              <b>Amman FRP Roofings</b>
              {addressLines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </span>
          </address>
          <p>Serving customers since {foundedYear}.</p>
          <a href={directions} target="_blank" rel="noreferrer">
            Open directions <MoveUpRight />
          </a>
        </div>
        <iframe
          title="Map showing Amman FRP Roofings, Kamalapuram, Omalur"
          src={mapEmbed}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
      <Link className="button button-teal" to="/estimation">
        Get an estimation on WhatsApp <ArrowRight />
      </Link>
    </div>
  )
}
function Privacy() {
  return (
    <div className="page-shell wide">
      <span className="mono-label">
        <i /> LEGAL / PRIVACY
      </span>
      <h1>
        Privacy
        <br />
        <em>information.</em>
      </h1>
      <div className="privacy-copy">
        <h2>Estimation details</h2>
        <p>
          Information entered in the estimation form is held temporarily in the
          page to prepare a WhatsApp message. This website does not submit that
          form information to Firestore, local storage, or an enquiry database.
          When you continue, WhatsApp opens with the message prefilled; you
          choose whether to send it under WhatsApp’s terms and privacy
          practices.
        </p>
        <h2>Website administration</h2>
        <p>
          Firebase Authentication is used solely for authorized website
          administrators. Public website content may be read from Firebase when
          configured.
        </p>
        <p>
          Business should review this policy to reflect final hosting, Firebase
          and WhatsApp privacy practices.
        </p>
      </div>
    </div>
  )
}
function NotFound() {
  return (
    <div className="page-shell wide not-found">
      <span className="mono-label">
        <i /> 404 / ROUTE NOT FOUND
      </span>
      <h1>
        This page took
        <br />
        <em>a different route.</em>
      </h1>
      <p>Try the product index or return to the main experience.</p>
      <Link to="/" className="button button-teal">
        Back to home <ArrowRight />
      </Link>
    </div>
  )
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="wide footer-main">
        <div>
          <Brand />
          <p>
            FRP roofing, doors and lining solutions for residential, commercial
            and industrial needs.
          </p>
          <a href="tel:+919345988469" className="footer-contact">
            <Phone /> {phone}
          </a>
          <address className="footer-address">
            <MapPin />
            <span>{addressText}</span>
          </address>
        </div>
        <div>
          <small>EXPLORE</small>
          <Link to="/about">About us</Link>
          <Link to="/applications">Applications</Link>
          <Link to="/gallery">Gallery</Link>
          <Link to="/privacy-policy">Privacy policy</Link>
        </div>
        <div>
          <small>PRODUCTS</small>
          {starterProducts.map((p) => (
            <Link key={p.slug} to={`/products/${p.slug}`}>
              {p.name}
            </Link>
          ))}
        </div>
        <div>
          <small>LET’S CONNECT</small>
          <a href={whatsapp} target="_blank" rel="noreferrer">
            WhatsApp our team <MoveUpRight />
          </a>
          <a href={directions} target="_blank" rel="noreferrer">
            Get directions <MoveUpRight />
          </a>
          <Link className="button button-teal" to="/estimation">
            Get estimation <ArrowRight />
          </Link>
        </div>
      </div>
      <div className="footer-signature">
        <div className="wide">
          <b>AMMAN FRP ROOFINGS</b>
          <div>
            <span>© {new Date().getFullYear()} Amman FRP Roofings · Since {foundedYear}</span>
            <a
              href="https://dpbtechnologies.tech"
              target="_blank"
              rel="noreferrer"
            >
              Designed & Developed by DPB Technologies <MoveUpRight />
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
function SiteShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main>{children}</main>
      <Footer />
      <div className="desktop-contact-float">
        <a
          href={whatsapp}
          aria-label="WhatsApp"
          target="_blank"
          rel="noreferrer"
        >
          <MessageCircle />
        </a>
        <button
          aria-label="Back to top"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <ArrowUp />
        </button>
      </div>
      <div className="mobile-contact-bar">
        <a href="tel:+919345988469">
          <Phone />
          Call
        </a>
        <a href={whatsapp} target="_blank" rel="noreferrer">
          <MessageCircle />
          WhatsApp
        </a>
        <Link to="/estimation">
          <ArrowRight />
          Estimate
        </Link>
      </div>
    </>
  )
}

function AdminLogin() {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    if (!auth) {
      setError('Firebase is not configured.')
      return
    }
    setBusy(true)
    const fd = new FormData(e.currentTarget)
    try {
      const result = await signInWithEmailAndPassword(
        auth,
        String(fd.get('email')),
        String(fd.get('password')),
      )
      const token = await result.user.getIdTokenResult(true)
      if (token.claims.admin !== true) {
        await signOut(auth)
        setError('This account is not authorized for website administration.')
        return
      }
      location.href = '/admin/dashboard'
    } catch {
      setError('Unable to sign in. Check your credentials and try again.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="admin-auth">
      <div className="admin-auth-brand">
        <Brand />
        <span>SECURE ADMIN ACCESS</span>
      </div>
      <form onSubmit={submit}>
        <span className="mono-label">
          <i /> AMMAN FRP / ADMIN
        </span>
        <h1>Sign in.</h1>
        <p>Authorized administrators only.</p>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}
        <button className="button button-teal" disabled={busy}>
          {busy ? 'Checking…' : 'Sign in'} <ArrowRight />
        </button>
        <button
          type="button"
          className="forgot-link"
          onClick={async () => {
            const email = prompt(
              'Enter the administrator email for a password reset.',
            )
            if (email && auth) {
              try {
                await sendPasswordResetEmail(auth, email)
                setError('If the account exists, a reset email has been sent.')
              } catch {
                setError('Could not send a reset email.')
              }
            }
          }}
        >
          Forgot password?
        </button>
        {!firebaseConfigured && (
          <small className="auth-warning">
            Configure Firebase variables to enable admin access.
          </small>
        )}
      </form>
    </div>
  )
}
function AdminGuard({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [authorized, setAuthorized] = useState(false)
  const navigate = useNavigate()
  useEffect(() => {
    if (!auth) {
      setReady(true)
      return
    }
    return auth.onAuthStateChanged(async (user) => {
      if (!user) {
        setAuthorized(false)
        setReady(true)
        return
      }
      try {
        const token = await user.getIdTokenResult(true)
        setAuthorized(token.claims.admin === true)
      } catch { setAuthorized(false) }
      finally { setReady(true) }
    })
  }, [])
  useEffect(() => {
    if (ready && !authorized) navigate('/admin/login', { replace: true })
  }, [ready, authorized, navigate])
  if (!ready) return <div className="auth-loading">VERIFYING ADMIN CLAIM…</div>
  if (!authorized) return null
  return <>{children}</>
}
function AdminPanel() {
  const [user, setUser] = useState('Admin')
  const [counts, setCounts] = useState({ products: 0, media: 0, gallery: 0 })
  const [section, setSection] = useState('Dashboard')
  const navigate = useNavigate()
  const adminLocation = useLocation()
  const [items, setItems] = useState<Record<string, unknown>[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const sections = [
    ['Dashboard', Box],
    ['Products', Package],
    ['Media Library', Images],
    ['Gallery', Images],
    ['Website Content', FileText],
    ['Business Settings', Settings],
  ] as const
  useEffect(() => {
    const route =
      adminLocation.pathname.split('/').filter(Boolean)[1] ?? 'dashboard'
    const key =
      route === 'products'
        ? 'Products'
        : route === 'media'
          ? 'Media Library'
          : route === 'gallery'
            ? 'Gallery'
            : route === 'content'
              ? 'Website Content'
              : route === 'settings'
                ? 'Business Settings'
                : 'Dashboard'
    setSection(key)
    setError('')
  }, [adminLocation.pathname])
  const showMessage = useCallback((text: string) => setError(text), [])
  useEffect(() => {
    if (auth?.currentUser) setUser(auth.currentUser.email ?? 'Admin')
    if (db && section === 'Dashboard') {
      const firestore = db
      void Promise.all(
        ['products', 'media', 'gallery'].map((x) =>
          getCountFromServer(collection(firestore, x))
            .then((s) => s.data().count)
            .catch(() => 0),
        ),
      ).then(([products, media, gallery]) =>
        setCounts({ products, media, gallery }),
      )
    }
  }, [section])
  useEffect(() => {
    if (!db || section === 'Dashboard' || section === 'Gallery') return
    setItems([])
    let active = true
    const col =
      section === 'Products'
        ? 'products'
        : section === 'Media Library'
          ? 'media'
          : section === 'Gallery'
            ? 'gallery'
            : section === 'Website Content'
              ? 'websiteContent'
              : 'businessSettings'
    void getDocs(query(collection(db, col), limit(100)))
      .then((s) => { if (active) setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))) })
      .catch(() => setError('Could not load records. Check your connection and administrator permissions.'))
    return () => { active = false }
  }, [section])
  async function logout() {
    if (auth) await signOut(auth)
    location.href = '/admin/login'
  }
  async function createProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!db) return
    setBusy(true)
    const form = e.currentTarget
    const f = new FormData(form)
    const name = String(f.get('name')).trim()
    const slug = slugify(String(f.get('slug') || name))
    if (!slug) {
      setError('Enter a product name or slug using letters or numbers.')
      setBusy(false)
      return
    }
    if (items.some((x) => x.slug === slug) || starterProducts.some((x) => x.slug === slug)) {
      setError(`A product with the web address “/products/${slug}” already exists. Choose a different slug.`)
      setBusy(false)
      return
    }
    const docData = {
      name,
      slug,
      categoryId: slugify(String(f.get('category') || 'FRP')),
      categoryName: String(f.get('category') || 'FRP'),
      shortDescription: String(f.get('shortDescription')),
      description: String(f.get('description')),
      features: String(f.get('features')).split('\n').filter(Boolean),
      applications: String(f.get('applications')).split('\n').filter(Boolean),
      published: f.get('published') === 'on',
      displayOrder: Number(f.get('displayOrder') || 0),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }
    try {
      await addDoc(collection(db, 'products'), docData)
      form.reset()
      const s = await getDocs(query(collection(db, 'products'), limit(100)))
      setItems(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      setError(`Product saved. Web address: /products/${slug}`)
    } catch {
      setError('Could not save product. Check Firestore rules.')
    } finally {
      setBusy(false)
    }
  }
  async function importDrive(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!auth?.currentUser) return
    setBusy(true)
    setError('')
    const form = e.currentTarget
    const fd = new FormData(form)
    try {
      const token = await auth.currentUser.getIdToken()
      const res = await fetch('/api/import-drive-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ url: fd.get('url'), title: fd.get('title') }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? 'Import failed')
      setError('Image imported and published.')
      form.reset()
      setItems(current => [data.media, ...current])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import failed.')
    } finally {
      setBusy(false)
    }
  }
  async function uploadImage(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!db || !storage) return
    setBusy(true)
    setError('')
    const form = e.currentTarget
    const f = new FormData(form)
    const file = f.get('image')
    if (!(file instanceof File) || !file.size) {
      setError('Choose an image file.')
      setBusy(false)
      return
    }
    if (
      !file.type.startsWith('image/') ||
      file.type === 'image/svg+xml' ||
      file.size > 12 * 1024 * 1024
    ) {
      setError('Use a raster image under 12 MB.')
      setBusy(false)
      return
    }
    try {
      const path = `${f.get('published') === 'on' ? 'public' : 'private'}/media/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      const uploaded = await uploadBytes(ref(storage, path), file, {
        contentType: file.type,
      })
      const url = await getDownloadURL(uploaded.ref)
      const record = {
        title: String(f.get('title') || file.name),
        altText: String(f.get('altText') || ''),
        caption: String(f.get('caption') || ''),
        sourceType: 'upload',
        storagePath: path,
        publicImageUrl: url,
        thumbnailUrl: url,
        mimeType: file.type,
        fileSize: file.size,
        category: String(f.get('category') || 'Other'),
        published: f.get('published') === 'on',
        featured: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      }
      const media = await addDoc(collection(db, 'media'), record)
      const toGallery = record.published && f.get('addToGallery') === 'on'
      if (toGallery)
        await addDoc(collection(db, 'gallery'), { mediaId: media.id, caption: record.caption || record.title, published: true, displayOrder: Date.now(), createdAt: serverTimestamp() })
      setItems(current => [{ id: media.id, ...record }, ...current])
      form.reset()
      setError(toGallery ? 'Image uploaded and added to the website gallery.' : record.published ? 'Image uploaded. Use the Gallery section to show it on the website.' : 'Image uploaded privately (not visible on the website).')
    } catch {
      setError(
        'Upload failed. Check Firebase Storage rules and administrator claims.',
      )
    } finally {
      setBusy(false)
    }
  }
  async function editContent(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!db) return
    const f = new FormData(e.currentTarget)
    const key = String(f.get('sectionKey'))
    try { await setDoc(
      doc(db, 'websiteContent', key),
      {
        sectionKey: key,
        heading: String(f.get('heading')),
        description: String(f.get('description')),
        published: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    )
    setError('Website content saved.')
    } catch { setError('Could not save content. Check your connection and administrator permissions.') }
  }
  return (
    <div className="admin-dashboard">
      <aside>
        <Brand />
        <span>ADMIN WORKSPACE</span>
        {sections.map(([name, Icon]) => (
          <button
            className={section === name ? 'active' : ''}
            onClick={() => {
              setSection(name)
              const path = (
                {
                  Dashboard: 'dashboard',
                  Products: 'products',
                  'Media Library': 'media',
                  Gallery: 'gallery',
                  'Website Content': 'content',
                  'Business Settings': 'settings',
                } as Record<string, string>
              )[name]
              navigate(`/admin/${path}`)
            }}
            key={name}
          >
            <Icon />
            {name}
          </button>
        ))}
        <button className="admin-logout" onClick={() => void logout()}>
          <LogOut />
          Log out
        </button>
      </aside>
      <main>
        <header>
          <span>ADMIN / {section.toUpperCase()}</span>
          <a href="/" target="_blank" rel="noreferrer">
            View website <MoveUpRight />
          </a>
        </header>
        <div className="admin-area">
          <div className="admin-title">
            <span className="mono-label">
              <i /> CONTROL ROOM / {section.toUpperCase()}
            </span>
            <h1>{section === 'Dashboard' ? 'Overview' : section}</h1>
            <p>Manage the Amman FRP Roofings website.</p>
          </div>
          {error && <div className="admin-message">{error}</div>}
          {section === 'Dashboard' ? (
            <>
              <div className="admin-counts">
                {[
                  ['Products', counts.products],
                  ['Media items', counts.media],
                  ['Gallery images', counts.gallery],
                ].map(([a, b]) => (
                  <div key={String(a)}>
                    <small>{a}</small>
                    <b>{b}</b>
                  </div>
                ))}
              </div>
              <div className="admin-welcome">
                <Layers3 />
                <div>
                  <h2>Welcome, {user}</h2>
                  <p>
                    Products, image import and content changes are managed here.
                    No customer estimation details are collected by the site.
                  </p>
                </div>
              </div>
            </>
          ) : section === 'Products' ? (
            <>
              <form className="admin-edit-form" onSubmit={createProduct}>
                <h2>Add product</h2>
                <input required name="name" placeholder="Product name" />
                <input name="slug" placeholder="Web address (optional, e.g. frp-water-tank)" pattern="[A-Za-z0-9 -]*" title="Letters, numbers, spaces or dashes" />
                <select name="category" defaultValue="Roofing" aria-label="Product category">
                  <option>Roofing</option>
                  <option>Doors</option>
                  <option>Linings</option>
                  <option>Tanks</option>
                  <option>Other</option>
                </select>
                <input
                  required
                  name="shortDescription"
                  placeholder="Short description"
                />
                <textarea name="description" placeholder="Full description" />
                <textarea
                  name="features"
                  placeholder="Features — one per line"
                />
                <textarea
                  name="applications"
                  placeholder="Applications — one per line"
                />
                <input
                  type="number"
                  name="displayOrder"
                  placeholder="Display order"
                />
                <label className="check-row">
                  <input name="published" type="checkbox" /> Publish product
                </label>
                <button className="button button-teal" disabled={busy}>
                  Save product <Check />
                </button>
              </form>
              <AdminTable
                items={items}
                onDelete={async (id) => {
                  if (db && confirm('Delete this product?')) {
                    try {
                      await deleteDoc(doc(db, 'products', id))
                      setItems((v) => v.filter((x) => x.id !== id))
                      setError('Product deleted.')
                    } catch {
                      setError('Could not delete the product.')
                    }
                  }
                }}
              />
            </>
          ) : section === 'Media Library' ? (
            <>
              <>
                <form className="admin-edit-form" onSubmit={importDrive}>
                  <h2>Import public Google Drive image</h2>
                  <input
                    required
                    name="url"
                    type="url"
                    placeholder="Google Drive sharing URL"
                  />
                  <input required name="title" placeholder="Image title" />
                  <p>
                    File must be shared as Anyone with the link — Viewer. The
                    importer copies the image into Firebase Storage.
                  </p>
                  <button className="button button-teal" disabled={busy}>
                    <Upload /> {busy ? 'Importing…' : 'Validate and import'}
                  </button>
                </form>
                <form className="admin-edit-form" onSubmit={uploadImage}>
                  <h2>Upload from this device</h2>
                  <input
                    required
                    name="image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                  />
                  <input name="title" placeholder="Image title" />
                  <input name="altText" placeholder="Alternative text" />
                  <input name="caption" placeholder="Caption" />
                  <select name="category">
                    <option>Other</option>
                    <option>Homepage Hero</option>
                    <option>FRP Roofing Sheets</option>
                    <option>FRP Doors</option>
                    <option>FRP Linings</option>
                    <option>Applications</option>
                    <option>Projects</option>
                  </select>
                  <label className="check-row">
                    <input name="published" type="checkbox" /> Publish (allowed on the public website)
                  </label>
                  <label className="check-row">
                    <input name="addToGallery" type="checkbox" /> Also show it in the website Gallery (needs Publish)
                  </label>
                  <button className="button button-teal" disabled={busy}>
                    <Upload /> Upload image
                  </button>
                </form>
              </>
              <AdminTable
                items={items}
                onDelete={async (id) => {
                  const item = items.find((x) => x.id === id)
                  if (!db || !confirm('Delete this image permanently? It will also be removed from the website gallery.')) return
                  try {
                    const linked = await getDocs(query(collection(db, 'gallery'), where('mediaId', '==', id)))
                    await Promise.all(linked.docs.map((d) => deleteDoc(d.ref)))
                    await deleteDoc(doc(db, 'media', id))
                    if (storage && item?.storagePath) await deleteObject(ref(storage, String(item.storagePath))).catch(() => undefined)
                    setItems((v) => v.filter((x) => x.id !== id))
                    setError('Image deleted.')
                  } catch {
                    setError('Could not delete the image.')
                  }
                }}
              />
            </>
          ) : section === 'Gallery' ? (
            <GalleryManager onMessage={showMessage} />
          ) : section === 'Website Content' ? (
            <>
              <form className="admin-edit-form" onSubmit={editContent}>
                <h2>Edit public section</h2>
                <input
                  required
                  name="sectionKey"
                  placeholder="Section key, e.g. homepage"
                />
                <input name="heading" placeholder="Heading" />
                <textarea name="description" placeholder="Description" />
                <button className="button button-teal">
                  Save content <Check />
                </button>
              </form>
              <AdminTable items={items} />
            </>
          ) : (
            <AdminTable items={items} />
          )}
        </div>
      </main>
    </div>
  )
}
const hiddenColumns = new Set(['storagePath', 'thumbnailUrl', 'mimeType', 'sourceType', 'categoryId', 'createdAt', 'driveFileId', 'sha256', 'width', 'height'])
const columnLabels: Record<string, string> = {
  publicImageUrl: 'Image', name: 'Name', title: 'Title', slug: 'Web address', categoryName: 'Category', category: 'Category',
  published: 'Published', displayOrder: 'Order', updatedAt: 'Updated', fileSize: 'Size', altText: 'Alt text', caption: 'Caption',
  shortDescription: 'Summary', sectionKey: 'Section', heading: 'Heading', description: 'Description',
}
function formatCell(key: string, value: unknown): React.ReactNode {
  if (value === undefined || value === null || value === '') return '—'
  if (key === 'publicImageUrl') return <img className="admin-thumb" src={String(value)} alt="" loading="lazy" />
  if (typeof value === 'boolean') return value ? 'Yes' : 'No'
  if (key === 'fileSize' && typeof value === 'number') return `${(value / 1024 / 1024).toFixed(1)} MB`
  if (typeof value === 'object' && value && 'toDate' in value && typeof (value as { toDate: unknown }).toDate === 'function')
    return (value as { toDate: () => Date }).toDate().toLocaleDateString()
  if (Array.isArray(value)) return value.join(', ').slice(0, 70)
  if (typeof value === 'object') return '—'
  return String(value).slice(0, 70)
}
function AdminTable({
  items,
  onDelete,
}: {
  items: Record<string, unknown>[]
  onDelete?: (id: string) => void
}) {
  if (!items.length) return <div className="admin-empty">No records yet.</div>
  const keys = [...new Set(items.flatMap((x) => Object.keys(x)))]
    .filter((k) => k !== 'id' && !hiddenColumns.has(k))
    .sort((a, b) => (a === 'publicImageUrl' ? -1 : b === 'publicImageUrl' ? 1 : (a in columnLabels ? 0 : 1) - (b in columnLabels ? 0 : 1)))
    .slice(0, 6)
  return (
    <div className="admin-table">
      <table>
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k}>{columnLabels[k] ?? k}</th>
            ))}
            {onDelete && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {items.map((r, i) => (
            <tr key={String(r.id ?? i)}>
              {keys.map((k) => (
                <td key={k}>{formatCell(k, r[k])}</td>
              ))}
              {onDelete && (
                <td>
                  <button onClick={() => onDelete(String(r.id))}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
}

function App() {
  const loc = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    const brand = 'Amman FRP Roofings'
    const pages: Record<string, [string, string]> = {
      '/': [`${brand} | FRP Roofing Sheets, Doors, Linings & Tanks Manufacturer`, `Since 2000, ${brand} (Omalur, Salem) manufactures FRP roofing sheets, translucent sheets, FRP doors, FRP linings and FRP tanks. Call +91 93459 88469 for a free estimate.`],
      '/about': [`About Us | ${brand} – FRP Manufacturing`, `${brand} has manufactured FRP roofing sheets, doors, linings and tanks in Kamalapuram, Omalur, Salem since 2000. Quality, strength and durability.`],
      '/products': [`FRP Products – Roofing Sheets, Doors & Linings | ${brand}`, `Browse FRP roofing sheets, FRP doors and FRP lining solutions from ${brand}. Compare features and applications and request a quote.`],
      '/applications': [`FRP Applications – Industrial, Commercial & Residential | ${brand}`, `See where FRP roofing sheets, doors and linings from ${brand} are used: warehouses, industrial sheds, parking, homes, bathrooms and storage tanks.`],
      '/gallery': [`FRP Product Gallery – Tanks, Sheets & Roofing | ${brand}`, `Photos of FRP tanks, corrugated FRP roofing sheets and profiled FRP sheets made in the ${brand} workshop.`],
      '/contact': [`Contact ${brand} – Call +91 93459 88469`, `Visit ${brand} at 9/103 Dharmapuri Main Road, near IOC Petrol Pump, Kamalapuram, Omalur, Salem – 636309, or call/WhatsApp +91 93459 88469.`],
      '/estimation': [`Free FRP Roofing Estimate | ${brand}`, `Get a free estimate for FRP roofing sheets, doors or linings. Share your project size and location and ${brand} will get back to you.`],
      '/privacy-policy': [`Privacy Policy | ${brand}`, `How ${brand} handles information submitted through this website.`],
    }
    const product = starterProducts.find((p) => loc.pathname.endsWith(p.slug))
    const [title, description] = product
      ? [`${product.name} Manufacturer | ${brand}`, `${product.short_description} ${product.description}`.slice(0, 158)]
      : (pages[loc.pathname] ?? [brand, pages['/'][1]])
    document.title = title
    const site = (import.meta.env.VITE_SITE_URL || location.origin).replace(/\/$/, '')
    const url = `${site}${loc.pathname === '/' ? '/' : loc.pathname}`
    const setMeta = (attr: 'name' | 'property', key: string, content: string) => {
      let tag = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)
      if (!tag) {
        tag = document.createElement('meta')
        tag.setAttribute(attr, key)
        document.head.appendChild(tag)
      }
      tag.content = content
    }
    setMeta('name', 'description', description)
    setMeta('property', 'og:title', title)
    setMeta('property', 'og:description', description)
    setMeta('property', 'og:url', url)
    setMeta('property', 'og:image', `${site}/images/og-image.jpg`)
    setMeta('name', 'twitter:title', title)
    setMeta('name', 'twitter:description', description)
    setMeta('name', 'twitter:image', `${site}/images/og-image.jpg`)
    let canonical = document.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    )
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.appendChild(canonical)
    }
    canonical.href = url
    let robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    if (!robots) {
      robots = document.createElement('meta')
      robots.name = 'robots'
      document.head.appendChild(robots)
    }
    robots.content =
      loc.pathname.startsWith('/admin') ||
      import.meta.env.VITE_NOINDEX === 'true'
        ? 'noindex,nofollow'
        : 'index,follow,max-image-preview:large'
  }, [loc.pathname])
  return (
    <>
      <SmoothScroll />
      <Routes>
        <Route
          path="/"
          element={
            <SiteShell>
              <Home />
            </SiteShell>
          }
        />
        <Route
          path="/about"
          element={
            <SiteShell>
              <About />
            </SiteShell>
          }
        />
        <Route
          path="/products"
          element={
            <SiteShell>
              <ProductIndex />
            </SiteShell>
          }
        />
        <Route
          path="/products/:slug"
          element={
            <SiteShell>
              <ProductDetail />
            </SiteShell>
          }
        />
        <Route
          path="/applications"
          element={
            <SiteShell>
              <Applications />
            </SiteShell>
          }
        />
        <Route
          path="/gallery"
          element={
            <SiteShell>
              <Gallery />
            </SiteShell>
          }
        />
        <Route
          path="/contact"
          element={
            <SiteShell>
              <Contact />
            </SiteShell>
          }
        />
        <Route
          path="/estimation"
          element={
            <SiteShell>
              <Estimation />
            </SiteShell>
          }
        />
        <Route
          path="/privacy-policy"
          element={
            <SiteShell>
              <Privacy />
            </SiteShell>
          }
        />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin/*"
          element={
            <AdminGuard>
              <AdminPanel />
            </AdminGuard>
          }
        />
        <Route
          path="*"
          element={
            <SiteShell>
              <NotFound />
            </SiteShell>
          }
        />
      </Routes>
    </>
  )
}
export default App
