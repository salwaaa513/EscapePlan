import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Compass, MapPin, Star } from 'lucide-react';
import { startPlanning } from '../utils/startPlanning';
import { useTrip } from '../context/TripContext';

const FLOATING_PILLS = [
  {
    id: 'lawang-sewu',
    name: 'Lawang Sewu',
    meta: 'Rp20rb',
    hasStar: false,
    city: 'Semarang',
    positionClass: 'top-[54%] left-[7%]',
    delay: '0s',
  },
  {
    id: 'prambanan',
    name: 'Prambanan',
    meta: '4.7',
    hasStar: true,
    city: 'Yogyakarta',
    positionClass: 'top-[60%] left-[55%] -translate-x-1/2',
    delay: '1.1s',
  },
  {
    id: 'bromo',
    name: 'Bromo',
    meta: 'Alam',
    hasStar: false,
    city: 'Surabaya',
    positionClass: 'top-[55%] right-[9%]',
    delay: '2.2s',
  },
];

const CONTRAIL_SEGMENTS = 20;

function evalCubicBezier(t, p0, p1, p2, p3) {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;

  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function evalCubicBezierTangent(t, p0, p1, p2, p3) {
  const u = 1 - t;
  return {
    dx:
      3 * u * u * (p1.x - p0.x) +
      6 * u * t * (p2.x - p1.x) +
      3 * t * t * (p3.x - p2.x),
    dy:
      3 * u * u * (p1.y - p0.y) +
      6 * u * t * (p2.y - p1.y) +
      3 * t * t * (p3.y - p2.y),
  };
}

export default function HeroSection({ onExploreClick }) {
  const { setIsMascotModalOpen, handleExploreCity, navigateTo } = useTrip();
  const heroRef = useRef(null);
  const bgParallaxRef = useRef(null);
  const planeWrapperRef = useRef(null);
  const planeVisualRef = useRef(null);
  const contrailLinesRef = useRef([]);
  const pillRefs = useRef({});
  const hoverTargetRef = useRef(null);
  const takeoffRef = useRef({ active: false, start: 0 });

  const [hoveredPillId, setHoveredPillId] = useState(null);

  useEffect(() => {
    let rafId = null;
    const startTime = performance.now();
    const initialRect = heroRef.current?.getBoundingClientRect();
    const initW = initialRect?.width || 1200;
    const initH = initialRect?.height || 720;

    const state = {
      targetBgX: 0,
      targetBgY: 0,
      bgX: 0,
      bgY: 0,
      planeX: initW * 0.08,
      planeY: initH * 0.14,
      facing: 1,
      tilt: 0,
      scrollY: window.scrollY || 0,
      trail: [],
      frameCount: 0,
    };

    const handleMouseMove = (e) => {
      if (!heroRef.current) return;
      const rect = heroRef.current.getBoundingClientRect();
      const relX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
      const relY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

      state.targetBgX = -relX * 18;
      state.targetBgY = -relY * 18;
    };

    const handleMouseLeave = () => {
      state.targetBgX = 0;
      state.targetBgY = 0;
    };

    const handleScroll = () => {
      state.scrollY = window.scrollY || 0;
    };

    const tick = (now) => {
      const elapsed = (now - startTime) / 1000;
      const rect = heroRef.current?.getBoundingClientRect();
      const width = rect?.width || 1200;
      const height = rect?.height || 720;

      state.bgX += (state.targetBgX - state.bgX) * 0.06;
      state.bgY += (state.targetBgY - state.bgY) * 0.06;

      if (bgParallaxRef.current) {
        bgParallaxRef.current.style.transform = `translate3d(${state.bgX.toFixed(2)}px, ${state.bgY.toFixed(2)}px, 0)`;
      }

      const prevX = state.planeX;
      const prevY = state.planeY;

      let targetX;
      let targetY;
      let tangentDx = 1;
      let tangentDy = 0;
      let lerpFactor = 0.07;

      if (takeoffRef.current.active) {
        const boostElapsed = (now - takeoffRef.current.start) / 1000;
        targetX = width + 220;
        targetY = -140;
        lerpFactor = 0.095;
        state.facing = 1;
        state.tilt = -24;

        if (boostElapsed > 1.35) {
          takeoffRef.current.active = false;
          state.planeX = width * 0.08;
          state.planeY = height * 0.14;
          state.trail = [];
        }
      } else if (hoverTargetRef.current) {
        const orbitAngle = elapsed * 1.4;
        targetX = hoverTargetRef.current.x + Math.cos(orbitAngle) * 28;
        targetY = hoverTargetRef.current.y + Math.sin(orbitAngle) * 10;
        lerpFactor = 0.055;
        tangentDx = state.planeX - prevX;
        tangentDy = state.planeY - prevY;
      } else {
        const scrollClimbY = -Math.min(160, state.scrollY * 0.3);
        const cycle = (elapsed * 0.055) % 1;
        const isOutbound = cycle < 0.5;
        const s = isOutbound ? cycle * 2 : (cycle - 0.5) * 2;
        const easedT = 0.5 - 0.5 * Math.cos(Math.PI * s);

        const pLeft = { x: width * 0.07, y: height * 0.15 + scrollClimbY };
        const pRight = { x: width * 0.93, y: height * 0.12 + scrollClimbY };

        const p0 = isOutbound ? pLeft : pRight;
        const p3 = isOutbound ? pRight : pLeft;
        const p1 = isOutbound
          ? { x: width * 0.34, y: height * 0.07 + scrollClimbY }
          : { x: width * 0.66, y: height * 0.06 + scrollClimbY };
        const p2 = isOutbound
          ? { x: width * 0.66, y: height * 0.21 + scrollClimbY }
          : { x: width * 0.34, y: height * 0.2 + scrollClimbY };

        const pt = evalCubicBezier(easedT, p0, p1, p2, p3);
        const tangent = evalCubicBezierTangent(easedT, p0, p1, p2, p3);
        targetX = pt.x;
        targetY = pt.y;
        tangentDx = tangent.dx;
        tangentDy = tangent.dy;
      }

      state.planeX += (targetX - state.planeX) * lerpFactor;
      state.planeY += (targetY - state.planeY) * lerpFactor;

      if (!takeoffRef.current.active) {
        const vx = state.planeX - prevX;
        const vy = state.planeY - prevY;
        const useVectorX =
          hoverTargetRef.current || Math.hypot(vx, vy) > 1.2 ? vx : tangentDx;
        const useVectorY =
          hoverTargetRef.current || Math.hypot(vx, vy) > 1.2 ? vy : tangentDy;

        if (useVectorX > 0.25) state.facing = 1;
        else if (useVectorX < -0.25) state.facing = -1;

        const rawDeg =
          Math.atan2(useVectorY, Math.max(0.01, Math.abs(useVectorX))) *
          (180 / Math.PI);
        const clampedTilt = Math.max(-18, Math.min(18, rawDeg * 0.85));
        state.tilt += (clampedTilt - state.tilt) * 0.1;
      }

      if (planeWrapperRef.current) {
        planeWrapperRef.current.style.transform = `translate3d(${state.planeX.toFixed(2)}px, ${state.planeY.toFixed(2)}px, 0) translate(-50%, -50%)`;
      }

      if (planeVisualRef.current) {
        planeVisualRef.current.style.transform = `scaleX(${state.facing}) rotate(${state.tilt.toFixed(2)}deg)`;
      }

      state.frameCount += 1;
      if (state.frameCount % 2 === 0) {
        const tailX = state.planeX - state.facing * 42;
        const tailY = state.planeY + 4;
        const lastPt = state.trail[state.trail.length - 1];
        if (!lastPt || Math.hypot(tailX - lastPt.x, tailY - lastPt.y) > 4) {
          state.trail.push({ x: tailX, y: tailY });
          if (state.trail.length > CONTRAIL_SEGMENTS + 1) {
            state.trail.shift();
          }
        }
      }

      for (let i = 0; i < CONTRAIL_SEGMENTS; i += 1) {
        const lineEl = contrailLinesRef.current[i];
        if (!lineEl) continue;
        const ptA = state.trail[i];
        const ptB = state.trail[i + 1];
        if (ptA && ptB) {
          const fadeOpacity = ((i + 1) / state.trail.length) * 0.6;
          lineEl.setAttribute('x1', ptA.x.toFixed(1));
          lineEl.setAttribute('y1', ptA.y.toFixed(1));
          lineEl.setAttribute('x2', ptB.x.toFixed(1));
          lineEl.setAttribute('y2', ptB.y.toFixed(1));
          lineEl.setAttribute('stroke-opacity', fadeOpacity.toFixed(2));
        } else {
          lineEl.setAttribute('stroke-opacity', '0');
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const heroEl = heroRef.current;
    if (heroEl) {
      heroEl.addEventListener('mousemove', handleMouseMove, { passive: true });
      heroEl.addEventListener('mouseleave', handleMouseLeave, { passive: true });
    }
    window.addEventListener('scroll', handleScroll, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      if (heroEl) {
        heroEl.removeEventListener('mousemove', handleMouseMove);
        heroEl.removeEventListener('mouseleave', handleMouseLeave);
      }
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handlePillEnter = (pillId) => {
    setHoveredPillId(pillId);
    const heroEl = heroRef.current;
    const pillEl = pillRefs.current[pillId];
    if (!heroEl || !pillEl) return;

    const heroRect = heroEl.getBoundingClientRect();
    const pillRect = pillEl.getBoundingClientRect();

    hoverTargetRef.current = {
      id: pillId,
      x: pillRect.left - heroRect.left + pillRect.width / 2,
      y: Math.max(56, pillRect.top - heroRect.top - 52),
    };
  };

  const handlePillLeave = () => {
    setHoveredPillId(null);
    hoverTargetRef.current = null;
  };

  const handlePlaneClick = () => {
    takeoffRef.current = { active: true, start: performance.now() };
    window.setTimeout(() => {
      setIsMascotModalOpen(true);
    }, 360);
  };

  return (
    <section
      ref={heroRef}
      id="beranda"
      className="relative -mt-[68px] w-full min-h-[700px] lg:min-h-[760px] flex items-start overflow-hidden bg-[#92C5EB]"
    >
      {/* Latar Gambar Indonesia dengan Mask Atas Lembut */}
      <div
        ref={bgParallaxRef}
        style={{
          WebkitMaskImage:
            'linear-gradient(to bottom, transparent 0%, black 22%)',
          maskImage:
            'linear-gradient(to bottom, transparent 0%, black 22%)',
        }}
        className="pointer-events-none absolute bottom-0 -inset-x-4 h-[68%] will-change-transform"
      >
        <img
          src="/images/hero-indonesia.jpg"
          alt="Pemandangan wisata alam dan landmark Indonesia"
          className="w-full h-full object-cover object-bottom animate-ken-burns"
        />
      </div>

      {/* Gradasi Kabut / Awan Tipis di Tepi Bawah Menyatu ke Warm Sand (#FAF7F2) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 z-10"
        style={{
          background:
            'linear-gradient(to bottom, rgba(250, 247, 242, 0) 0%, rgba(250, 247, 242, 0.72) 58%, #FAF7F2 100%)',
        }}
      />

      {/* Jejak Contrail Tipis Memudar Halus */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-10 overflow-visible"
      >
        {Array.from({ length: CONTRAIL_SEGMENTS }).map((_, idx) => (
          <line
            key={idx}
            ref={(el) => {
              contrailLinesRef.current[idx] = el;
            }}
            x1="0"
            y1="0"
            x2="0"
            y2="0"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0"
          />
        ))}
      </svg>

      {/* Pesawat Interaktif */}
      <div
        ref={planeWrapperRef}
        className="absolute top-0 left-0 z-30 will-change-transform"
      >
        <button
          type="button"
          onClick={handlePlaneClick}
          aria-label="Pesawat EscapePlan — klik untuk memilih paket liburan"
          className="group relative cursor-pointer focus:outline-none"
        >
          <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute -top-8 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-full bg-primary text-white font-heading font-semibold text-[11px] whitespace-nowrap">
            Klik untuk pilih paket
          </span>
          <img
            ref={planeVisualRef}
            src="/images/airplane.png"
            alt="Pesawat EscapePlan"
            className="w-24 sm:w-32 md:w-36 h-auto select-none will-change-transform"
          />
        </button>
      </div>

      {/* Blok Tipografi Hero di Ruang Langit Atas */}
      <div className="relative z-20 max-w-6xl mx-auto w-full px-6 pt-24 md:pt-28 pb-32 text-center space-y-3 pointer-events-none">
        <div
          style={{ animationDelay: '0ms' }}
          className="animate-hero-fade-up inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-bg-primary border border-border-subtle text-primary font-heading font-semibold text-xs"
        >
          <Compass className="w-3.5 h-3.5" strokeWidth={1.75} />
          <span>Perencana Liburan Mahasiswa</span>
        </div>

        <h1
          style={{ animationDelay: '80ms' }}
          className="animate-hero-fade-up mx-auto max-w-3xl font-heading font-extrabold text-3xl sm:text-5xl lg:text-[54px] tracking-tight text-text-primary leading-[1.12] [text-shadow:0_2px_12px_rgba(255,255,255,0.85)]"
        >
          Liburan seru, kantong tetap aman.
        </h1>

        <p
          style={{ animationDelay: '180ms' }}
          className="animate-hero-fade-up mx-auto max-w-2xl text-sm sm:text-lg font-medium text-text-primary leading-relaxed [text-shadow:0_1px_8px_rgba(255,255,255,0.85)]"
        >
          Temukan tempat liburan yang pas di Jakarta, Bandung, Yogyakarta,
          Semarang, dan Surabaya sesuai gaya jalan-jalan dan budget tiketmu.
        </p>

        <div
          style={{ animationDelay: '280ms' }}
          className="animate-hero-fade-up pt-1 flex flex-wrap items-center justify-center gap-3 pointer-events-auto"
        >
          <button
            type="button"
            onClick={() => startPlanning(navigateTo)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cta hover:bg-cta-hover text-white font-heading font-semibold text-sm transition-colors"
          >
            <span>Mulai Rencanakan</span>
            <ArrowDown className="w-4 h-4" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={onExploreClick}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-bg-primary hover:bg-badge text-primary border border-border-subtle font-heading font-semibold text-sm transition-colors"
          >
            <span>Jelajahi Destinasi</span>
            <ArrowRight className="w-4 h-4" strokeWidth={2} />
          </button>
        </div>
      </div>

      {/* 3 Floating Pins Landmark */}
      <div className="hidden sm:block">
        {FLOATING_PILLS.map((pill) => {
          const isHovered = hoveredPillId === pill.id;
          return (
            <div
              key={pill.id}
              ref={(el) => {
                pillRefs.current[pill.id] = el;
              }}
              className={`absolute z-20 ${pill.positionClass}`}
            >
              <button
                type="button"
                onMouseEnter={() => handlePillEnter(pill.id)}
                onMouseLeave={handlePillLeave}
                onClick={() => handleExploreCity(pill.city)}
                style={{ animationDelay: pill.delay }}
                className={`animate-pill-bob cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-heading font-semibold whitespace-nowrap transition-colors ${
                  isHovered
                    ? 'bg-primary text-white border-primary'
                    : 'bg-bg-primary text-text-primary border-border-subtle hover:border-primary'
                }`}
              >
                <MapPin
                  className={`w-3.5 h-3.5 ${isHovered ? 'text-white' : 'text-primary'}`}
                  strokeWidth={1.75}
                />
                <span>{pill.name}</span>
                <span className={isHovered ? 'text-white/80' : 'text-text-secondary'}>
                  ·
                </span>
                {pill.hasStar && (
                  <Star
                    className={`w-3.5 h-3.5 ${
                      isHovered ? 'text-white fill-white' : 'text-cta fill-cta'
                    }`}
                    strokeWidth={1.75}
                  />
                )}
                <span>{pill.meta}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Pills responsif di layar mobile */}
      <div className="sm:hidden absolute bottom-16 inset-x-4 z-20 flex flex-wrap justify-center gap-2">
        {FLOATING_PILLS.map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => handleExploreCity(pill.city)}
            style={{ animationDelay: pill.delay }}
            className="animate-pill-bob inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-bg-primary border border-border-subtle text-[11px] font-heading font-semibold text-text-primary"
          >
            <MapPin className="w-3 h-3 text-primary" strokeWidth={1.75} />
            <span>
              {pill.name} · {pill.meta}
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
