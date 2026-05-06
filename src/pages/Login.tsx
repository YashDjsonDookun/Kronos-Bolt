import { useEffect, useRef, useState } from 'react';
import { Zap, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Theme } from '../types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  opacity: number;
}

const bootSteps = [
  { text: 'Initializing KRONOS kernel...', duration: 400 },
  { text: 'Loading AI agent framework v2.1...', duration: 350 },
  { text: 'Connecting to PMO intelligence mesh...', duration: 500 },
  { text: 'Calibrating SLA prediction models...', duration: 300 },
  { text: 'Synchronizing MAC3 delivery pipelines...', duration: 450 },
  { text: 'Activating risk detection agents...', duration: 380 },
  { text: 'Loading compliance & audit modules...', duration: 420 },
  { text: 'Establishing secure governance layer...', duration: 350 },
  { text: 'Deploying 7 smart agents across 11 perimeters...', duration: 500 },
  { text: 'KRONOS PMO Intelligence online.', duration: 700 },
];

export default function Login({ theme: _theme }: { theme: Theme }) {
  const { login } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number>();
  const particlesRef = useRef<Particle[]>([]);

  const [logoVisible, setLogoVisible] = useState(false);
  const [shieldVisible, setShieldVisible] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [currentStep, setCurrentStep] = useState(-1);
  const [fadeOut, setFadeOut] = useState(false);

  // Initialize particles
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const particles: Particle[] = [];
    for (let i = 0; i < 80; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        radius: Math.random() * 2 + 1,
        opacity: Math.random() * 0.5 + 0.3,
      });
    }
    particlesRef.current = particles;
  }, []);

  // Particle animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const particles = particlesRef.current;

      // Update and draw particles
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        // Wrap around edges
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        // Draw particle
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 229, 255, ${p.opacity})`;
        ctx.fill();
      });

      // Draw connections
      particles.forEach((p1, i) => {
        particles.slice(i + 1).forEach((p2) => {
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 120) {
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            const opacity = (1 - distance / 120) * 0.15;
            ctx.strokeStyle = `rgba(0, 229, 255, ${opacity})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        });
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Boot sequence
  useEffect(() => {
    const timers: NodeJS.Timeout[] = [];

    // Phase 1: Logo fade in
    timers.push(setTimeout(() => setLogoVisible(true), 0));

    // Phase 2: Shield appears
    timers.push(setTimeout(() => setShieldVisible(true), 800));

    // Phase 3: Boot steps
    let totalTime = 1200;
    bootSteps.forEach((step, index) => {
      timers.push(setTimeout(() => {
        setCurrentStep(index);
      }, totalTime));

      totalTime += step.duration;

      timers.push(setTimeout(() => {
        setCompletedSteps((prev) => [...prev, index]);
      }, totalTime));
    });

    // Fade out and login
    timers.push(setTimeout(() => {
      setFadeOut(true);
    }, totalTime + 400));

    timers.push(setTimeout(() => {
      login('pmo');
    }, totalTime + 1200));

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [login]);

  return (
    <div className="fixed inset-0 bg-gray-950 overflow-hidden">
      {/* Canvas particle field */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
      />

      {/* Hex grid pattern */}
      <div
        className="absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='52' viewBox='0 0 60 52' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0l25.98 15v22L30 52 4.02 37V15z' fill='none' stroke='%2300e5ff' stroke-width='1'/%3E%3C/svg%3E")`,
          backgroundSize: '60px 52px',
        }}
      />

      {/* Scan line */}
      <div
        className="absolute left-0 right-0 h-0.5 bg-cyan-400 shadow-[0_0_10px_rgba(0,229,255,0.8)]"
        style={{
          animation: 'scan 4s linear infinite',
        }}
      />

      {/* Main content */}
      <div
        className={`absolute inset-0 flex flex-col items-center justify-center transition-opacity duration-[800ms] ${
          fadeOut ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {/* Logo */}
        <div
          className={`flex items-center gap-4 mb-8 transition-all duration-700 ${
            logoVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <Zap
            className="w-16 h-16 text-cyan-400"
            style={{
              filter: 'drop-shadow(0 0 20px rgba(0, 229, 255, 0.6))',
            }}
          />
          <h1
            className="text-6xl font-bold text-cyan-400 tracking-wider"
            style={{
              textShadow: '0 0 30px rgba(0, 229, 255, 0.5)',
              fontFamily: 'system-ui, -apple-system, sans-serif',
            }}
          >
            KRONOS
          </h1>
        </div>

        {/* Shield */}
        <div
          className={`mb-12 transition-all duration-700 ${
            shieldVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
        >
          <Shield
            className="w-12 h-12 text-teal-400"
            style={{
              filter: 'drop-shadow(0 0 15px rgba(8, 145, 178, 0.6))',
              animation: 'shimmer 2s ease-in-out infinite',
            }}
          />
        </div>

        {/* Boot steps */}
        <div className="w-full max-w-2xl px-8 space-y-3">
          {bootSteps.map((step, index) => {
            const isVisible = currentStep >= index;
            const isComplete = completedSteps.includes(index);
            const isCurrent = currentStep === index && !isComplete;

            return (
              <div
                key={index}
                className={`flex items-center gap-3 transition-all duration-300 ${
                  isVisible ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
                }`}
              >
                <div
                  className={`w-2 h-2 rounded-full flex-shrink-0 transition-colors duration-300 ${
                    isComplete
                      ? 'bg-green-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]'
                      : isCurrent
                      ? 'bg-cyan-400 shadow-[0_0_8px_rgba(0,229,255,0.8)] animate-pulse'
                      : 'bg-gray-700'
                  }`}
                />
                <span
                  className="text-gray-300 text-sm tracking-wide"
                  style={{
                    fontFamily: 'ui-monospace, monospace',
                  }}
                >
                  {step.text}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <style>{`
        @keyframes scan {
          0% {
            top: 0;
          }
          100% {
            top: 100%;
          }
        }

        @keyframes shimmer {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.6;
          }
        }
      `}</style>
    </div>
  );
}
