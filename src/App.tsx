import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { initHeroCanvas } from './webgl/heroCanvas';
import { initSpecsCanvas } from './webgl/specsCanvas';
import aeroxFrontLed from './assets/images/aerox_front_led_1798695035182.jpg';
import aeroxSideProfile from './assets/images/aerox_side_profile_1798695037046.jpg';
import aeroxRearAngle from './assets/images/aerox_rear_angle_1798695037571.jpg';
import aeroxDayRide from './assets/images/aerox_day_ride_1798695037243.jpg';
import aeroxNightRide from './assets/images/aerox_night_ride_1798695036579.jpg';

gsap.registerPlugin(ScrollTrigger);

type FinishId =
  | 'matte-black'
  | 'cyan-storm'
  | 'silver'
  | 'black-raven'
  | 'racing-blue';
type VariantLabel = 'Standard' | 'ABS / S Version';

interface BagItem {
  finish: FinishId;
  variant: VariantLabel;
  price: number;
  qty: number;
}

const HERO_CUTOUT_SRC = '/assets/aerox/aerox-hero-4k.png';

const FINISH_META: Record<
  FinishId,
  { name: string; dot: string; thumb: string; alt: string }
> = {
  'matte-black': {
    name: 'Matte Black',
    dot: '#1e2022',
    thumb: '/assets/aerox/thumb-matte-black.png',
    alt: 'Yamaha Aerox S 155 in Matte Black with rose-gold graphics',
  },
  'cyan-storm': {
    name: 'Cyan Storm',
    dot: '#00a3b4',
    thumb: '/assets/aerox/thumb-cyan-storm.png',
    alt: 'Yamaha Aerox 155 in Cyan Storm slate gray finish',
  },
  silver: {
    name: 'Silver',
    dot: '#c4c9ce',
    thumb: '/assets/aerox/thumb-silver.png',
    alt: 'Yamaha Aerox 155 in Metallic Silver finish',
  },
  'black-raven': {
    name: 'Black Raven',
    dot: '#2f3e4b',
    thumb: '/assets/aerox/thumb-black-raven.png',
    alt: 'Yamaha Aerox 155 in Black Raven finish',
  },
  'racing-blue': {
    name: 'Racing Blue',
    dot: '#1356c2',
    thumb: '/assets/aerox/thumb-racing-blue.png',
    alt: 'Yamaha Aerox 155 in Racing Blue finish',
  },
};

const VARIANT_OPTIONS: {
  variant: VariantLabel;
  price: number;
  scale: number;
  brakes: string;
  ignition: string;
}[] = [
  {
    variant: 'Standard',
    price: 124000,
    scale: 0.98,
    brakes: 'Front disc brake',
    ignition: 'Mechanical key shutter',
  },
  {
    variant: 'ABS / S Version',
    price: 145900,
    scale: 1.02,
    brakes: 'Front disc with single-channel ABS',
    ignition: 'Smart Key & Start-Stop System',
  },
];

const formatPHP = (amount: number) => `₱${amount.toLocaleString('en-PH')}`;

const SHOWCASE_STAGES = [
  {
    id: 'front',
    angle: 0,
    label: '0°',
    src: aeroxFrontLed,
    mirrored: false,
    alt: 'Yamaha Aerox S 155 dead-front studio view with illuminated twin-eye LED headlights',
    title: 'Twin-Eye LED Headlight',
    sub: '0° front view — drag or scroll to spin 360°',
  },
  {
    id: 'front-right',
    angle: 45,
    label: '45°',
    src: aeroxNightRide,
    mirrored: false,
    alt: 'Yamaha Aerox S 155 front-right three-quarter night stance with bright LED beams',
    title: 'Aerox S 155',
    sub: '45° stance — Matte Black armor with rose-gold sport graphics',
  },
  {
    id: 'side-right',
    angle: 90,
    label: '90°',
    src: aeroxSideProfile,
    mirrored: false,
    alt: 'Yamaha Aerox S 155 full right-side studio profile showing VVA bodywork',
    title: '155cc VVA Blue Core',
    sub: '90° profile — liquid-cooled power and sculpted fairing lines',
  },
  {
    id: 'rear-right',
    angle: 135,
    label: '135°',
    src: aeroxRearAngle,
    mirrored: false,
    alt: 'Yamaha Aerox S 155 rear-right three-quarter angle showing LED taillight and wide tire',
    title: 'Supersport Tail',
    sub: '135° rear view — sharp LED taillight, wide tire, dual coil shocks',
  },
  {
    id: 'rear-left',
    angle: 225,
    label: '225°',
    src: aeroxRearAngle,
    mirrored: true,
    alt: 'Yamaha Aerox S 155 rear-left three-quarter angle',
    title: 'Wide-Tire Balance',
    sub: '225° rear-left view — sculpted tail and confident stance',
  },
  {
    id: 'side-left',
    angle: 270,
    label: '270°',
    src: aeroxSideProfile,
    mirrored: true,
    alt: 'Yamaha Aerox S 155 left-side studio profile',
    title: 'Aggressive Silhouette',
    sub: '270° profile — sharp underbone geometry engineered for control',
  },
  {
    id: 'front-left',
    angle: 315,
    label: '315°',
    src: aeroxNightRide,
    mirrored: true,
    alt: 'Yamaha Aerox S 155 front-left three-quarter night stance',
    title: 'Night-Ready Optics',
    sub: '315° stance — glowing twin-eye beams built for dark streets',
  },
];

const normalizeDeg = (deg: number) => ((deg % 360) + 360) % 360;

export default function App() {
  // Always open in light mode regardless of browser dark-mode preference
  const [theme, setTheme] = useState<'dark' | 'light'>('light');
  const [finish, setFinish] = useState<FinishId>('matte-black');
  const [variant, setVariant] = useState<VariantLabel>('ABS / S Version');
  const [price, setPrice] = useState<number>(145900);
  const [activeStage, setActiveStage] = useState<number>(0);
  const [turntableDeg, setTurntableDeg] = useState<number>(0);
  const [isAutoSpin, setIsAutoSpin] = useState<boolean>(true);
  const [isOrbitDragging, setIsOrbitDragging] = useState<boolean>(false);
  const [captionBlur, setCaptionBlur] = useState<boolean>(false);
  const [splitPct, setSplitPct] = useState<number>(50);
  const [splitAnimate, setSplitAnimate] = useState<boolean>(false);
  const [bag, setBag] = useState<BagItem[]>([]);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [checkedOut, setCheckedOut] = useState<boolean>(false);
  const [orderTilt, setOrderTilt] = useState<{ rx: number; ry: number }>({
    rx: 0,
    ry: 0,
  });

  const heroCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const specsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const tiltWrapRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const showcaseRef = useRef<HTMLElement | null>(null);
  const frameRefs = useRef<(HTMLElement | null)[]>([]);
  const bentoGridRef = useRef<HTMLDivElement | null>(null);
  const compWrapRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef<boolean>(false);
  const isOrbitDraggingRef = useRef<boolean>(false);
  const orbitDragLastXRef = useRef<number>(0);
  const orbitAngleRef = useRef<number>(0);
  const orbitVelRef = useRef<number>(0);
  const orbitTargetRef = useRef<number | null>(null);
  const autoSpinRef = useRef<boolean>(true);
  const lastScrollProgressRef = useRef<number>(0);
  const stageIdxRef = useRef<number>(0);
  const displayedDegRef = useRef<number>(0);
  const stageTimerRef = useRef<number | null>(null);
  const checkoutTimerRef = useRef<number | null>(null);
  const selectedConfigRef = useRef<{
    finish: FinishId;
    variant: VariantLabel;
    price: number;
  }>({ finish: 'matte-black', variant: 'ABS / S Version', price: 145900 });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const prefersReduced = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const cleanupHeroGl = initHeroCanvas(heroCanvasRef.current);
    const cleanupSpecsGl = initSpecsCanvas(specsCanvasRef.current);

    let lenis: InstanceType<typeof Lenis> | null = null;
    let lenisTicker: ((time: number) => void) | null = null;
    if (!prefersReduced) {
      lenis = new Lenis({
        duration: 1.05,
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      });
      lenis.on('scroll', ScrollTrigger.update);
      lenisTicker = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(lenisTicker);
      gsap.ticker.lagSmoothing(0);
    }

    let targetRotX = 0;
    let targetRotY = 0;
    let scrollYaw = 0;
    let scrollLift = 0;
    let curRotX = 0;
    let curRotY = 0;
    let velX = 0;
    let velY = 0;
    let tiltTicker: (() => void) | null = null;

    const heroStage = heroStageRef.current;
    const onHeroMove = (e: PointerEvent) => {
      if (!heroStage) return;
      const rect = heroStage.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetRotY = nx * 18;
      targetRotX = -ny * 10;
    };
    const onHeroLeave = () => {
      targetRotX = 0;
      targetRotY = 0;
    };

    const onScrollHero = () => {
      const progress = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9)));
      scrollYaw = -progress * 26;
      scrollLift = -progress * 28;
    };

    if (heroStage && tiltWrapRef.current && !prefersReduced) {
      heroStage.addEventListener('pointermove', onHeroMove);
      heroStage.addEventListener('pointerleave', onHeroLeave);
      window.addEventListener('scroll', onScrollHero, { passive: true });
      tiltTicker = () => {
        const ax = (targetRotX - curRotX) * 0.08;
        const ay = (targetRotY + scrollYaw - curRotY) * 0.08;
        velX = (velX + ax) * 0.82;
        velY = (velY + ay) * 0.82;
        curRotX += velX;
        curRotY += velY;
        if (tiltWrapRef.current) {
          tiltWrapRef.current.style.transform = `translate3d(0, ${scrollLift.toFixed(1)}px, 0) rotateX(${curRotX.toFixed(2)}deg) rotateY(${curRotY.toFixed(2)}deg)`;
        }
        if (shadowRef.current) {
          shadowRef.current.style.transform = `translateX(${(-curRotY * 1.6).toFixed(1)}px) scale(${1 - Math.abs(curRotX) * 0.01})`;
        }
      };
      gsap.ticker.add(tiltTicker);
    }

    if (prefersReduced) {
      autoSpinRef.current = false;
      setIsAutoSpin(false);
    }

    // Continuous 60fps 3D turntable engine (auto-spin + drag inertia + scroll sync + snap targets)
    const applyOrbitFrames = (rawAngle: number) => {
      const deg = normalizeDeg(rawAngle);
      const frames = frameRefs.current;
      const count = SHOWCASE_STAGES.length;
      if (frames.length < count) return;

      // Find the two neighboring stops bracketing `deg`
      let i0 = 0;
      for (let i = 0; i < count; i++) {
        const a = SHOWCASE_STAGES[i].angle;
        const b = i === count - 1 ? 360 : SHOWCASE_STAGES[i + 1].angle;
        if (deg >= a && deg < b) {
          i0 = i;
          break;
        }
      }
      const i1 = (i0 + 1) % count;
      const a0 = SHOWCASE_STAGES[i0].angle;
      const a1 = i0 === count - 1 ? 360 : SHOWCASE_STAGES[i1].angle;
      const rawT = (deg - a0) / Math.max(1, a1 - a0);
      // Smoothstep easing for cinematic transition between real camera angles
      const t = rawT * rawT * (3 - 2 * rawT);

      for (let i = 0; i < count; i++) {
        const el = frames[i];
        if (!el) continue;
        if (i === i0) {
          el.style.opacity = (1 - t).toFixed(3);
          el.style.transform = `translate3d(0, 0, ${(-t * 90).toFixed(1)}px) rotateY(${(-t * 22).toFixed(2)}deg) scale(${(1 + t * 0.05).toFixed(3)})`;
          el.style.zIndex = t < 0.5 ? '2' : '1';
        } else if (i === i1) {
          el.style.opacity = t.toFixed(3);
          el.style.transform = `translate3d(0, 0, ${((t - 1) * 90).toFixed(1)}px) rotateY(${((1 - t) * 22).toFixed(2)}deg) scale(${(1 + (1 - t) * 0.05).toFixed(3)})`;
          el.style.zIndex = t >= 0.5 ? '2' : '1';
        } else {
          el.style.opacity = '0';
          el.style.zIndex = '0';
        }
      }

      const rounded = Math.round(deg) % 360;
      if (rounded !== displayedDegRef.current) {
        displayedDegRef.current = rounded;
        setTurntableDeg(rounded);
      }

      // Advance caption to nearest angle stop
      const nearestIdx = rawT < 0.5 ? i0 : i1;
      if (nearestIdx !== stageIdxRef.current) {
        stageIdxRef.current = nearestIdx;
        setCaptionBlur(true);
        if (stageTimerRef.current !== null) {
          window.clearTimeout(stageTimerRef.current);
        }
        stageTimerRef.current = window.setTimeout(() => {
          stageTimerRef.current = null;
          setActiveStage(nearestIdx);
          setCaptionBlur(false);
        }, 70);
      }
    };

    applyOrbitFrames(0);

    let lastTick = performance.now();
    const orbitTicker = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTick) * 0.001);
      lastTick = now;

      if (!isOrbitDraggingRef.current) {
        if (orbitTargetRef.current !== null) {
          const diff =
            ((orbitTargetRef.current - orbitAngleRef.current + 540) % 360) -
            180;
          if (Math.abs(diff) < 0.35) {
            orbitAngleRef.current = normalizeDeg(orbitTargetRef.current);
            orbitTargetRef.current = null;
          } else {
            orbitAngleRef.current = normalizeDeg(
              orbitAngleRef.current + diff * Math.min(1, dt * 7.5)
            );
          }
        } else if (Math.abs(orbitVelRef.current) > 0.4) {
          orbitAngleRef.current = normalizeDeg(
            orbitAngleRef.current + orbitVelRef.current * dt
          );
          orbitVelRef.current *= 0.92;
        } else if (autoSpinRef.current) {
          // Smooth showroom auto-rotation (~26 deg/s)
          orbitAngleRef.current = normalizeDeg(
            orbitAngleRef.current + 26 * dt
          );
        }
      }
      applyOrbitFrames(orbitAngleRef.current);
    };
    gsap.ticker.add(orbitTicker);

    const gsapCtx = gsap.context(() => {
      if (prefersReduced) return;

      if (showcaseRef.current) {
        ScrollTrigger.create({
          trigger: showcaseRef.current,
          start: 'top top',
          end: '+=240%',
          pin: true,
          onUpdate: (self: { progress: number }) => {
            const delta = self.progress - lastScrollProgressRef.current;
            lastScrollProgressRef.current = self.progress;
            if (Math.abs(delta) > 0.0005) {
              orbitTargetRef.current = null;
              orbitAngleRef.current = normalizeDeg(
                orbitAngleRef.current + delta * 360
              );
            }
          },
        });
      }

      if (bentoGridRef.current) {
        gsap.from('.reveal-tile', {
          y: 28,
          scale: 0.96,
          opacity: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: bentoGridRef.current,
            start: 'top 82%',
            once: true,
          },
        });
      }
    });

    return () => {
      if (stageTimerRef.current !== null) {
        window.clearTimeout(stageTimerRef.current);
        stageTimerRef.current = null;
      }
      if (checkoutTimerRef.current !== null) {
        window.clearTimeout(checkoutTimerRef.current);
        checkoutTimerRef.current = null;
      }
      cleanupHeroGl();
      cleanupSpecsGl();
      gsapCtx.revert();
      gsap.ticker.remove(orbitTicker);
      if (tiltTicker) gsap.ticker.remove(tiltTicker);
      if (lenisTicker) gsap.ticker.remove(lenisTicker);
      lenis?.destroy();
      heroStage?.removeEventListener('pointermove', onHeroMove);
      heroStage?.removeEventListener('pointerleave', onHeroLeave);
      window.removeEventListener('scroll', onScrollHero);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && drawerOpen) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const toggleAutoSpin = () => {
    const next = !isAutoSpin;
    autoSpinRef.current = next;
    orbitTargetRef.current = null;
    orbitVelRef.current = 0;
    setIsAutoSpin(next);
  };

  const selectStage = (idx: number) => {
    autoSpinRef.current = false;
    setIsAutoSpin(false);
    orbitVelRef.current = 0;
    orbitTargetRef.current = SHOWCASE_STAGES[idx].angle;
    stageIdxRef.current = idx;
    setCaptionBlur(true);
    if (stageTimerRef.current !== null) {
      window.clearTimeout(stageTimerRef.current);
    }
    stageTimerRef.current = window.setTimeout(() => {
      stageTimerRef.current = null;
      setActiveStage(idx);
      setCaptionBlur(false);
    }, 80);
  };

  const handleOrbitPointerDown = (e: {
    target: EventTarget;
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    if ((e.target as HTMLElement).closest('button')) return;
    isOrbitDraggingRef.current = true;
    setIsOrbitDragging(true);
    orbitTargetRef.current = null;
    orbitVelRef.current = 0;
    orbitDragLastXRef.current = e.clientX;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleOrbitPointerMove = (e: { clientX: number }) => {
    if (!isOrbitDraggingRef.current) return;
    const dx = e.clientX - orbitDragLastXRef.current;
    orbitDragLastXRef.current = e.clientX;
    // Dragging right spins backward; dragging left spins forward like a real turntable
    orbitAngleRef.current = normalizeDeg(orbitAngleRef.current - dx * 0.48);
    orbitVelRef.current = -dx * 22;
  };

  const handleOrbitPointerUp = () => {
    if (!isOrbitDraggingRef.current) return;
    isOrbitDraggingRef.current = false;
    setIsOrbitDragging(false);
  };

  const updateSplit = (pct: number, animate: boolean) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setSplitAnimate(animate);
    setSplitPct(clamped);
  };

  const handleCompPointerDown = (e: {
    currentTarget: HTMLDivElement;
    pointerId: number;
    clientX: number;
  }) => {
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerMove = (e: {
    currentTarget: HTMLDivElement;
    clientX: number;
  }) => {
    if (!isDraggingRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    updateSplit(((e.clientX - rect.left) / rect.width) * 100, false);
  };

  const handleCompPointerUp = () => {
    isDraggingRef.current = false;
  };

  const selectFinish = (nextFinish: FinishId) => {
    selectedConfigRef.current.finish = nextFinish;
    setFinish(nextFinish);
  };

  const selectVariant = (nextVariant: VariantLabel, nextPrice: number) => {
    selectedConfigRef.current.variant = nextVariant;
    selectedConfigRef.current.price = nextPrice;
    setVariant(nextVariant);
    setPrice(nextPrice);
  };

  const cancelPendingCheckout = () => {
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
      checkoutTimerRef.current = null;
      setCheckedOut(false);
    }
  };

  const addToBag = () => {
    cancelPendingCheckout();
    const activeCfg = selectedConfigRef.current;
    setBag((prev) => {
      const idx = prev.findIndex(
        (item) =>
          item.finish === activeCfg.finish &&
          item.variant === activeCfg.variant
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          finish: activeCfg.finish,
          variant: activeCfg.variant,
          price: activeCfg.price,
          qty: 1,
        },
      ];
    });
    setDrawerOpen(true);
  };

  const updateBagQty = (idx: number, delta: number) => {
    cancelPendingCheckout();
    setBag((prev) => {
      const next = [...prev];
      const updatedQty = next[idx].qty + delta;
      if (updatedQty <= 0) {
        next.splice(idx, 1);
      } else {
        next[idx] = { ...next[idx], qty: updatedQty };
      }
      return next;
    });
  };

  const handleCheckout = () => {
    if (checkedOut) return;
    if (checkoutTimerRef.current !== null) {
      window.clearTimeout(checkoutTimerRef.current);
    }
    setCheckedOut(true);
    checkoutTimerRef.current = window.setTimeout(() => {
      checkoutTimerRef.current = null;
      setBag([]);
      setCheckedOut(false);
      setDrawerOpen(false);
    }, 1100);
  };

  const totalQty = bag.reduce((sum, item) => sum + item.qty, 0);
  const totalPrice = bag.reduce((sum, item) => sum + item.price * item.qty, 0);
  const activeVariantMeta =
    VARIANT_OPTIONS.find((v) => v.variant === variant) ?? VARIANT_OPTIONS[1];
  const activeFinishMeta = FINISH_META[finish];

  return (
    <>
      <div className="grain-overlay" aria-hidden="true" />

      <header className="site-header" id="site-header">
        <div className="container header-inner">
          <a href="#hero" className="brand-lockup" aria-label="Yamaha Aerox 155 Home">
            <svg
              className="brand-mark"
              width="24"
              height="15"
              viewBox="0 0 28 18"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M2 16L10.5 3L16 11.5L19.5 6.5L26 16H2Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </svg>
            <span className="brand-wordmark">Aerox 155</span>
          </a>

          <nav className="header-nav" aria-label="Primary">
            <a href="#showcase" className="nav-link">
              Showcase
            </a>
            <a href="#craft" className="nav-link">
              Specs
            </a>
            <button
              type="button"
              className="icon-btn theme-toggle"
              id="theme-toggle"
              aria-label="Toggle color theme"
              title="Switch light or dark theme"
              onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            >
              <svg
                id="theme-icon-sun"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="128" cy="128" r="56" stroke="currentColor" strokeWidth="18" />
                <line x1="128" y1="24" x2="128" y2="44" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="128" y1="212" x2="128" y2="232" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="24" y1="128" x2="44" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="212" y1="128" x2="232" y2="128" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="54" x2="68" y2="68" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="188" x2="202" y2="202" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="54" y1="202" x2="68" y2="188" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
                <line x1="188" y1="68" x2="202" y2="54" stroke="currentColor" strokeWidth="18" strokeLinecap="round" />
              </svg>
              <svg
                id="theme-icon-moon"
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M210.69 158.18A96.78 96.78 0 0 1 192 160 96.11 96.11 0 0 1 96 64a96.78 96.78 0 0 1 1.82-18.69A96.04 96.04 0 1 0 210.69 158.18Z"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className="icon-btn bag-trigger"
              id="bag-trigger"
              aria-label="Open order bag"
              onClick={() => setDrawerOpen(true)}
            >
              <svg
                width="19"
                height="19"
                viewBox="0 0 256 256"
                fill="none"
                aria-hidden="true"
              >
                <rect
                  x="32"
                  y="72"
                  width="192"
                  height="144"
                  rx="16"
                  stroke="currentColor"
                  strokeWidth="18"
                />
                <path
                  d="M88 72V64a40 40 0 0 1 80 0v8"
                  stroke="currentColor"
                  strokeWidth="18"
                  strokeLinecap="round"
                />
              </svg>
              <span className="bag-count" id="bag-count">
                {totalQty}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main>
        {/* SECTION 1: Asymmetric Split Hero */}
        <section id="hero" className="hero">
          <canvas
            ref={heroCanvasRef}
            id="hero-gl-canvas"
            className="hero-canvas"
            aria-hidden="true"
          />

          <div className="container hero-grid">
            <div className="hero-copy">
              <h1 className="hero-title">Built to dominate.</h1>
              <p className="hero-sub">
                A sport automatic scooter powered by a 155cc liquid-cooled VVA
                engine, blending supersport aggression with sharp everyday
                control.
              </p>

              <div className="hero-actions">
                <a href="#order" className="btn btn-primary magnetic-btn">
                  Configure Aerox
                </a>
                <a href="#showcase" className="btn btn-ghost">
                  Explore
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <line
                      x1="64"
                      y1="64"
                      x2="192"
                      y2="192"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="88 192 192 192 192 88"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>
              </div>
            </div>

            <div className="hero-stage" ref={heroStageRef} id="hero-stage">
              <div
                className="hero-rim-glow"
                data-finish={finish}
                aria-hidden="true"
              />
              <div
                className="flask-tilt-wrap"
                ref={tiltWrapRef}
                id="flask-tilt-wrap"
              >
                <img
                  src={HERO_CUTOUT_SRC}
                  alt={activeFinishMeta.alt}
                  className="flask-hero-img"
                  id="hero-flask-img"
                  data-finish={finish}
                  width={1120}
                  height={820}
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="flask-shadow" ref={shadowRef} aria-hidden="true" />

              <div
                className="hero-swatches"
                role="radiogroup"
                aria-label="Select Aerox 155 colorway"
              >
                {(Object.keys(FINISH_META) as FinishId[]).map((key) => {
                  const meta = FINISH_META[key];
                  const isActive = finish === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      className={`swatch-btn${isActive ? ' is-active' : ''}`}
                      data-finish={key}
                      aria-checked={isActive}
                      aria-label={`${meta.name} colorway`}
                      onClick={() => selectFinish(key)}
                    >
                      <span
                        className="swatch-dot"
                        style={{ background: meta.dot }}
                      />
                      <span className="swatch-label">{meta.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Interactive 360° Spinning 3D Showcase */}
        <section id="showcase" ref={showcaseRef} className="showcase-pin">
          <div
            className={`showcase-viewport${isOrbitDragging ? ' is-dragging' : ''}`}
            id="showcase-viewport"
            onPointerDown={handleOrbitPointerDown}
            onPointerMove={handleOrbitPointerMove}
            onPointerUp={handleOrbitPointerUp}
            onPointerCancel={handleOrbitPointerUp}
          >
            <div className="showcase-frames" id="showcase-frames">
              {SHOWCASE_STAGES.map((stage, i) => (
                <figure
                  key={stage.id}
                  ref={(el: HTMLElement | null) => {
                    frameRefs.current[i] = el;
                  }}
                  className={`showcase-frame${i === 0 ? ' is-active' : ''}`}
                  data-index={i}
                >
                  <img
                    src={stage.src}
                    alt={stage.alt}
                    className={`showcase-img${stage.mirrored ? ' is-mirrored' : ''}`}
                    draggable={false}
                    referrerPolicy="no-referrer"
                  />
                </figure>
              ))}
            </div>

            <div className="showcase-hud">
              <div
                className={`showcase-caption${captionBlur ? ' is-blurring' : ''}`}
                id="showcase-caption"
              >
                <h2 className="caption-title" id="caption-title">
                  {SHOWCASE_STAGES[activeStage].title}
                </h2>
                <p className="caption-sub" id="caption-sub">
                  {SHOWCASE_STAGES[activeStage].sub}
                </p>
              </div>

              <div className="showcase-controls">
                <button
                  type="button"
                  className={`spin-toggle-btn${isAutoSpin ? ' is-playing' : ''}`}
                  aria-label={isAutoSpin ? 'Pause 360° rotation' : 'Play 360° rotation'}
                  title={isAutoSpin ? 'Pause auto-spin' : 'Auto-spin 360°'}
                  onClick={toggleAutoSpin}
                >
                  {isAutoSpin ? (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="5" width="4" height="14" rx="1" />
                      <rect x="14" y="5" width="4" height="14" rx="1" />
                    </svg>
                  ) : (
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <polygon points="7,4 20,12 7,20" />
                    </svg>
                  )}
                </button>
                <span className="angle-readout" aria-live="polite">
                  {turntableDeg}°
                </span>
                <div
                  className="showcase-dots"
                  role="tablist"
                  aria-label="360° rotation angles"
                >
                  {SHOWCASE_STAGES.map((stage, i) => (
                    <button
                      key={stage.id}
                      type="button"
                      role="tab"
                      aria-selected={activeStage === i}
                      className={`stage-dot${activeStage === i ? ' is-active' : ''}`}
                      aria-label={`Rotate to ${stage.label}`}
                      onClick={() => selectStage(i)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: Interactive Thermal Comparison Slider */}
        <section id="thermal" className="thermal-section">
          <div className="container thermal-grid">
            <div
              className="comparison-wrap"
              ref={compWrapRef}
              id="comparison-wrap"
              onPointerDown={handleCompPointerDown}
              onPointerMove={handleCompPointerMove}
              onPointerUp={handleCompPointerUp}
              onPointerCancel={handleCompPointerUp}
            >
              <div className="comparison-layer comparison-hot">
                <img
                  src={aeroxNightRide}
                  alt="Yamaha Aerox 155 in dark night lighting with glowing twin-eye LED headlights"
                  className="comparison-img"
                  referrerPolicy="no-referrer"
                />
                <span className="comparison-badge comparison-badge--night">
                  Night
                </span>
              </div>

              <div
                className="comparison-layer comparison-cold"
                id="comparison-cold"
                style={{
                  clipPath: `inset(0 ${100 - splitPct}% 0 0)`,
                  transition: splitAnimate
                    ? 'clip-path 380ms var(--ease-out)'
                    : 'none',
                }}
              >
                <img
                  src={aeroxDayRide}
                  alt="Yamaha Aerox 155 parked in bright daylight architectural plaza"
                  className="comparison-img"
                  referrerPolicy="no-referrer"
                />
                <span className="comparison-badge comparison-badge--day">
                  Day
                </span>
              </div>

              <div
                className={`comparison-handle${
                  splitPct <= 2 || splitPct >= 98 ? ' is-edge' : ''
                }`}
                id="comparison-handle"
                role="slider"
                tabIndex={0}
                aria-label="Compare day and night lighting"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(splitPct)}
                style={{
                  left: `clamp(22px, ${splitPct}%, calc(100% - 22px))`,
                  transition: splitAnimate
                    ? 'left 380ms var(--ease-out)'
                    : 'none',
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowLeft') updateSplit(splitPct - 8, true);
                  if (e.key === 'ArrowRight') updateSplit(splitPct + 8, true);
                }}
              >
                <div className="handle-line" />
                <div className="handle-knob">
                  <svg
                    width="19"
                    height="19"
                    viewBox="0 0 256 256"
                    fill="none"
                    aria-hidden="true"
                  >
                    <polyline
                      points="176 144 208 176 176 208"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="48"
                      y1="176"
                      x2="208"
                      y2="176"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                    <polyline
                      points="80 112 48 80 80 48"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <line
                      x1="208"
                      y1="80"
                      x2="48"
                      y2="80"
                      stroke="currentColor"
                      strokeWidth="20"
                      strokeLinecap="round"
                    />
                  </svg>
                </div>
              </div>
            </div>

            <div className="thermal-copy">
              <h2 className="section-title">Day runs or night streets.</h2>
              <p className="section-sub">
                Dual-eye LED headlights slice through dark avenues with crisp
                visibility, while sculpted sport bodywork stands out under full
                sunlight.
              </p>

              <div
                className="segmented-control"
                role="tablist"
                aria-label="Lighting comparison"
              >
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct >= 98 ? ' is-active' : ''}`}
                  aria-selected={splitPct >= 98}
                  onClick={() => updateSplit(100, true)}
                >
                  Day Ride
                </button>
                <button
                  type="button"
                  role="tab"
                  className={`seg-btn${splitPct <= 2 ? ' is-active' : ''}`}
                  aria-selected={splitPct <= 2}
                  onClick={() => updateSplit(0, true)}
                >
                  Night Ride
                </button>
              </div>

              <div className="thermal-metrics">
                <div className="metric-item">
                  <span className="metric-value">155 cc</span>
                  <span className="metric-label">Blue Core VVA</span>
                </div>
                <div className="metric-item">
                  <span className="metric-value">15.4 PS</span>
                  <span className="metric-label">Peak horsepower</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: Asymmetric 3-Tile Editorial Bento */}
        <section id="craft" className="bento-section">
          <div className="container">
            <div className="section-header-stack">
              <h2 className="section-title">Engineered to lead.</h2>
            </div>

            <div className="bento-grid" ref={bentoGridRef}>
              <article className="bento-tile bento-tall reveal-tile">
                <img
                  src={aeroxFrontLed}
                  alt="Yamaha Aerox 155 dead-front studio shot showing glowing twin-eye LED headlight"
                  className="bento-img"
                  referrerPolicy="no-referrer"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">LED & Front ABS</h3>
                  <p className="bento-sub">
                    Sharp twin-eye headlight paired with confident disc braking
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-top reveal-tile">
                <img
                  src={aeroxRearAngle}
                  alt="Yamaha Aerox S 155 rear three-quarter angle with glowing LED taillight and exhaust"
                  className="bento-img"
                  referrerPolicy="no-referrer"
                />
                <div className="bento-footer">
                  <h3 className="bento-title">Supersport Tail</h3>
                  <p className="bento-sub">
                    Wide rear sport tire, LED taillight, and dual shocks
                  </p>
                </div>
              </article>

              <article className="bento-tile bento-bottom reveal-tile">
                <canvas
                  ref={specsCanvasRef}
                  id="specs-gl-canvas"
                  className="specs-canvas"
                  aria-hidden="true"
                />
                <div className="bento-footer bento-footer-specs">
                  <div>
                    <h3 className="bento-title">155 cc</h3>
                    <p className="bento-sub">125 kg wet weight</p>
                  </div>
                  <span className="spec-badge">VVA Blue Core</span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* SECTION 5: Interactive Colorway & Variant Configurator + Order */}
        <section id="order" className="order-section">
          <div className="container order-grid">
            <div
              className="order-preview"
              id="order-preview"
              onPointerMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
                const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
                setOrderTilt({ rx: -ny * 8, ry: nx * 16 });
              }}
              onPointerLeave={() => setOrderTilt({ rx: 0, ry: 0 })}
            >
              <div
                className="hero-rim-glow"
                data-finish={finish}
                aria-hidden="true"
              />
              <div className="order-plinth" aria-hidden="true" />
              <img
                src={HERO_CUTOUT_SRC}
                alt={activeFinishMeta.alt}
                className="order-flask-img"
                id="order-flask-img"
                data-finish={finish}
                width={1120}
                height={820}
                referrerPolicy="no-referrer"
                style={{
                  transform: `rotateX(${orderTilt.rx.toFixed(1)}deg) rotateY(${orderTilt.ry.toFixed(1)}deg) scale(${activeVariantMeta.scale})`,
                }}
              />
            </div>

            <div className="order-panel">
              <h2 className="section-title">Yamaha Aerox 155</h2>
              <p className="order-price" id="order-price">
                {formatPHP(price)}
              </p>

              <div className="config-group">
                <span className="config-label">Colorway</span>
                <div className="option-row" id="order-finish-row">
                  {(Object.keys(FINISH_META) as FinishId[]).map((key) => {
                    const meta = FINISH_META[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        className={`pill-option${
                          finish === key ? ' is-active' : ''
                        }`}
                        onClick={() => selectFinish(key)}
                      >
                        <img
                          src={meta.thumb}
                          alt=""
                          className="swatch-thumb"
                          aria-hidden="true"
                        />
                        {meta.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="config-group">
                <span className="config-label">Variant</span>
                <div className="option-row" id="order-size-row">
                  {VARIANT_OPTIONS.map((opt) => (
                    <button
                      key={opt.variant}
                      type="button"
                      className={`pill-option${
                        variant === opt.variant ? ' is-active' : ''
                      }`}
                      onClick={() => {
                        selectVariant(opt.variant, opt.price);
                      }}
                    >
                      {opt.variant}
                    </button>
                  ))}
                </div>
              </div>

              <div className="spec-list">
                <div className="spec-row">
                  <span className="spec-key">Engine</span>
                  <span className="spec-val">155cc liquid-cooled VVA</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Brakes</span>
                  <span className="spec-val">{activeVariantMeta.brakes}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Ignition</span>
                  <span className="spec-val">{activeVariantMeta.ignition}</span>
                </div>
                <div className="spec-row">
                  <span className="spec-key">Warranty</span>
                  <span className="spec-val">3-year / 30,000 km</span>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-full magnetic-btn"
                id="add-to-bag-btn"
                onClick={addToBag}
              >
                <span className="btn-label" id="add-to-bag-label">
                  Reserve Unit - {formatPHP(price)}
                </span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span className="footer-brand">Aerox 155</span>
          <span className="footer-tag">Built to dominate.</span>
          <span className="footer-copy">© 2026 Yamaha Aerox 155</span>
        </div>
      </footer>

      {/* Slide-Over Order Bag Drawer */}
      <div
        className="drawer-backdrop"
        id="drawer-backdrop"
        hidden={!drawerOpen}
        onClick={() => setDrawerOpen(false)}
      />
      <aside
        className="bag-drawer"
        id="bag-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        hidden={!drawerOpen}
      >
        <div className="drawer-header">
          <h2 id="drawer-title" className="drawer-title">
            Reservation
          </h2>
          <button
            type="button"
            className="icon-btn"
            id="drawer-close"
            aria-label="Close reservation bag"
            onClick={() => setDrawerOpen(false)}
          >
            <svg
              width="19"
              height="19"
              viewBox="0 0 256 256"
              fill="none"
              aria-hidden="true"
            >
              <line
                x1="200"
                y1="56"
                x2="56"
                y2="200"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
              <line
                x1="200"
                y1="200"
                x2="56"
                y2="56"
                stroke="currentColor"
                strokeWidth="20"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="drawer-body" id="drawer-body">
          <div className="drawer-empty" id="drawer-empty" hidden={bag.length > 0}>
            <p>Your reservation list is empty.</p>
            <a
              href="#order"
              className="btn btn-primary btn-sm"
              id="drawer-empty-cta"
              onClick={() => setDrawerOpen(false)}
            >
              Select Aerox 155
            </a>
          </div>

          <div className="drawer-items" id="drawer-items" hidden={bag.length === 0}>
            {bag.map((item, idx) => (
              <div key={`${item.finish}-${item.variant}`} className="bag-item">
                <img
                  src={HERO_CUTOUT_SRC}
                  alt={FINISH_META[item.finish].alt}
                  className="bag-item-thumb"
                  data-finish={item.finish}
                  referrerPolicy="no-referrer"
                />
                <div className="bag-item-info">
                  <div className="bag-item-name">Yamaha Aerox 155</div>
                  <div className="bag-item-meta">
                    {FINISH_META[item.finish].name} - {item.variant} (
                    {formatPHP(item.price)})
                  </div>
                  <div className="bag-qty-row">
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Decrease quantity"
                      onClick={() => updateBagQty(idx, -1)}
                    >
                      -
                    </button>
                    <span className="bag-qty">{item.qty}</span>
                    <button
                      type="button"
                      className="qty-btn"
                      aria-label="Increase quantity"
                      onClick={() => updateBagQty(idx, 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="drawer-footer" id="drawer-footer" hidden={bag.length === 0}>
          <div className="drawer-total-row">
            <span>Total</span>
            <span className="drawer-total" id="drawer-total">
              {formatPHP(totalPrice)}
            </span>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-full"
            id="checkout-btn"
            disabled={checkedOut}
            onClick={handleCheckout}
          >
            {checkedOut ? 'Reservation Confirmed' : 'Confirm Reservation'}
          </button>
        </div>
      </aside>
    </>
  );
}
