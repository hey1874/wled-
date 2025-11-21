import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";

// Helper to format RGB string
const getRGB = (r: number, g: number, b: number) => `rgb(${r}, ${g}, ${b})`;

const App = () => {
  const [power, setPower] = useState(true);
  const [red, setRed] = useState(255);
  const [green, setGreen] = useState(100);
  const [blue, setBlue] = useState(50);
  const [brightness, setBrightness] = useState(100);
  
  // WLED State
  const [showSettings, setShowSettings] = useState(false);
  const [wledIp, setWledIp] = useState("192.168.1.100");
  const [isWledSync, setIsWledSync] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');

  // Presets
  const presets = [
    { r: 255, g: 255, b: 255, label: "Day" },
    { r: 255, g: 50, b: 50, label: "Red" },
    { r: 50, g: 255, b: 100, label: "Green" },
    { r: 50, g: 100, b: 255, label: "Blue" },
    { r: 255, g: 180, b: 50, label: "Warm" },
    { r: 255, g: 0, b: 255, label: "Neon" },
  ];

  const handlePreset = (p: { r: number; g: number; b: number }) => {
    setRed(p.r);
    setGreen(p.g);
    setBlue(p.b);
    if (!power) setPower(true);
  };

  // WLED Sync Logic with Debounce
  useEffect(() => {
    if (!isWledSync || !wledIp) return;

    const syncToWled = async () => {
      setConnectionStatus('sending');
      try {
        // Convert percentage brightness to 0-255
        const bri255 = Math.round((brightness / 100) * 255);
        
        const payload = {
          on: power,
          bri: bri255,
          seg: [{
            col: [[red, green, blue]]
          }]
        };

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000);

        const response = await fetch(`http://${wledIp}/json/state`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: controller.signal
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          setConnectionStatus('ok');
          // Reset status to idle after a moment so the light doesn't stay stuck on 'sending'
          setTimeout(() => setConnectionStatus('idle'), 1000);
        } else {
          setConnectionStatus('error');
        }
      } catch (error) {
        console.error("WLED Sync Error:", error);
        setConnectionStatus('error');
      }
    };

    // Debounce the API call
    const debounceTimer = setTimeout(syncToWled, 150);

    return () => clearTimeout(debounceTimer);
  }, [red, green, blue, brightness, power, isWledSync, wledIp]);

  // CSS Variables for dynamic styling
  const styleVars = {
    "--r": red,
    "--g": green,
    "--b": blue,
    "--br": `${brightness}%`,
    "--color-lit": `rgb(${red}, ${green}, ${blue})`,
    "--glow-opacity": power ? brightness / 100 : 0,
  } as React.CSSProperties;

  return (
    <div className="scene" style={styleVars}>
      <div className="controller-case">
        {/* Header / Branding */}
        <div className="header">
          <div className="brand">LUMA<span style={{fontWeight: 300}}>PRO</span> <span className="model">WLED</span></div>
          <div className="header-controls">
            {/* Connection Status LED */}
            {isWledSync && (
                <div 
                    className={`status-led ${connectionStatus}`} 
                    title={`WLED Status: ${connectionStatus}`}
                />
            )}
            <button 
              className={`settings-btn ${showSettings ? 'active' : ''}`}
              onClick={() => setShowSettings(!showSettings)}
              title="WLED Settings"
            >
               <span className="btn-label">SETUP</span>
               <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
            </button>
          </div>
        </div>

        {/* WLED Settings Panel */}
        <div className={`settings-panel ${showSettings ? 'open' : ''}`}>
          <div className="settings-row">
            <label>WLED IP</label>
            <input 
              type="text" 
              value={wledIp} 
              onChange={(e) => setWledIp(e.target.value)} 
              placeholder="192.168.x.x"
            />
          </div>
          <div className="settings-row">
            <label>SYNC</label>
            <div className="toggle-switch">
               <input 
                 type="checkbox" 
                 checked={isWledSync} 
                 onChange={(e) => setIsWledSync(e.target.checked)}
                 id="sync-toggle"
               />
               <label htmlFor="sync-toggle" className="toggle-track">
                 <span className="toggle-knob"></span>
               </label>
            </div>
          </div>
          <div className="settings-note">
             Ensure your device is on the same network. Mixed content restrictions may apply if hosted via HTTPS.
          </div>
        </div>

        {/* The Lamp Display */}
        <div className="lamp-container">
          <div className="lamp-bezel">
            <div className={`lamp-lens ${power ? "on" : "off"}`}>
            </div>
          </div>
          {/* Ambient bloom that hits the casing */}
          <div className="ambient-glow"></div>
        </div>

        {/* Controls */}
        <div className="controls-area">
          
          {/* Power Switch */}
          <div className="power-row">
            <span className="label">MASTER POWER</span>
            <button 
              className={`power-btn ${power ? 'active' : ''}`}
              onClick={() => setPower(!power)}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path>
                <line x1="12" y1="2" x2="12" y2="12"></line>
              </svg>
            </button>
          </div>

          <div className="sliders">
            {/* Red Slider */}
            <div className="slider-group">
              <div className="slider-label">
                <span>R</span>
                <span className="value">{red}</span>
              </div>
              <div className="range-wrapper red-track">
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={red}
                  onChange={(e) => setRed(Number(e.target.value))}
                  disabled={!power}
                />
              </div>
            </div>

            {/* Green Slider */}
            <div className="slider-group">
              <div className="slider-label">
                <span>G</span>
                <span className="value">{green}</span>
              </div>
              <div className="range-wrapper green-track">
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={green}
                  onChange={(e) => setGreen(Number(e.target.value))}
                  disabled={!power}
                />
              </div>
            </div>

            {/* Blue Slider */}
            <div className="slider-group">
              <div className="slider-label">
                <span>B</span>
                <span className="value">{blue}</span>
              </div>
              <div className="range-wrapper blue-track">
                <input
                  type="range"
                  min="0"
                  max="255"
                  value={blue}
                  onChange={(e) => setBlue(Number(e.target.value))}
                  disabled={!power}
                />
              </div>
            </div>

            {/* Brightness Slider */}
            <div className="slider-group brightness-group">
              <div className="slider-label">
                <span>INTENSITY</span>
                <span className="value">{brightness}%</span>
              </div>
              <div className="range-wrapper bright-track">
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  disabled={!power}
                />
              </div>
            </div>
          </div>

          {/* Presets */}
          <div className="presets">
            {presets.map((p, i) => (
              <button
                key={i}
                className="preset-btn"
                style={{ backgroundColor: `rgb(${p.r},${p.g},${p.b})` }}
                onClick={() => handlePreset(p)}
                title={p.label}
              ></button>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        /* --- Layout & Base --- */
        .scene {
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 20px;
          perspective: 1000px;
        }

        .controller-case {
          width: 360px;
          background: linear-gradient(145deg, #2a2a2a, #1f1f1f);
          border-radius: 40px;
          padding: 30px;
          box-shadow: 
            20px 20px 60px #0d0d0d, 
            -5px -5px 20px #383838;
          border: 1px solid #333;
          position: relative;
          overflow: hidden;
          transition: height 0.3s ease;
        }

        /* Texture noise overlay */
        .controller-case::before {
          content: "";
          position: absolute;
          top: 0; left: 0; right: 0; bottom: 0;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.05'/%3E%3C/svg%3E");
          pointer-events: none;
          opacity: 0.4;
          z-index: 0;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 30px;
          position: relative;
          z-index: 2;
        }

        .brand {
          font-size: 18px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #888;
          text-shadow: -1px -1px 0 rgba(0,0,0,0.5), 1px 1px 0 rgba(255,255,255,0.1);
        }
        .model {
            font-size: 10px;
            background: #000;
            color: #f0932b;
            padding: 2px 6px;
            border-radius: 4px;
            vertical-align: middle;
            margin-left: 5px;
            letter-spacing: 1px;
        }

        .header-controls {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        /* Status LED for WLED Connection */
        .status-led {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #333;
            box-shadow: inset 1px 1px 2px rgba(0,0,0,0.8);
        }
        .status-led.sending { background: #f1c40f; box-shadow: 0 0 5px #f1c40f; animation: pulse 1s infinite; }
        .status-led.ok { background: #2ecc71; box-shadow: 0 0 5px #2ecc71; }
        .status-led.error { background: #e74c3c; box-shadow: 0 0 5px #e74c3c; }

        @keyframes pulse { 0% { opacity: 0.5; } 50% { opacity: 1; } 100% { opacity: 0.5; } }

        .settings-btn {
            display: flex;
            align-items: center;
            gap: 6px;
            background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.05);
            color: #666;
            cursor: pointer;
            padding: 4px 10px 4px 12px;
            border-radius: 20px;
            transition: background 0.2s, color 0.2s, transform 0.1s ease-out;
            user-select: none;
        }
        .settings-btn:hover { 
            color: #ccc; 
            background: rgba(255,255,255,0.08); 
            border-color: rgba(255,255,255,0.1);
        }
        .settings-btn:active {
            transform: scale(0.92);
            background: rgba(255,255,255,0.05); 
        }
        .settings-btn.active { 
            color: #fff; 
            background: rgba(255,255,255,0.1);
            border-color: rgba(255,255,255,0.2);
        }
        .settings-btn svg {
             transition: transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .settings-btn.active svg {
             transform: rotate(90deg);
        }
        
        .btn-label {
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1px;
        }

        /* Settings Panel */
        .settings-panel {
            background: #1a1a1a;
            margin: -10px -10px 20px -10px;
            padding: 0px 20px;
            border-radius: 12px;
            border: 1px solid #333;
            height: 0;
            opacity: 0;
            overflow: hidden;
            transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
            z-index: 2;
        }
        .settings-panel.open {
            height: 130px;
            opacity: 1;
            padding: 15px 20px;
            margin-bottom: 25px;
            box-shadow: inset 0 0 15px #000;
        }

        .settings-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
            font-size: 12px;
            color: #aaa;
        }
        .settings-row input[type="text"] {
            background: #111;
            border: 1px solid #333;
            color: #0f0;
            font-family: monospace;
            padding: 6px 10px;
            border-radius: 4px;
            width: 140px;
            text-align: right;
            outline: none;
            box-shadow: inset 2px 2px 5px rgba(0,0,0,0.5);
        }
        .settings-note {
            font-size: 9px;
            color: #555;
            line-height: 1.4;
            border-top: 1px solid #222;
            padding-top: 8px;
        }

        /* Custom Toggle Switch */
        .toggle-switch {
            position: relative;
            width: 40px;
            height: 20px;
        }
        .toggle-switch input { opacity: 0; width: 0; height: 0; }
        .toggle-track {
            position: absolute;
            cursor: pointer;
            top: 0; left: 0; right: 0; bottom: 0;
            background-color: #333;
            transition: .4s;
            border-radius: 34px;
            box-shadow: inset 2px 2px 4px rgba(0,0,0,0.5);
        }
        .toggle-knob {
            position: absolute;
            content: "";
            height: 14px;
            width: 14px;
            left: 3px;
            bottom: 3px;
            background-color: #777;
            transition: .4s;
            border-radius: 50%;
            box-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        input:checked + .toggle-track { background-color: #2a2a2a; }
        input:checked + .toggle-track .toggle-knob {
            transform: translateX(20px);
            background-color: #f0932b;
            box-shadow: 0 0 8px #f0932b;
        }

        /* --- The Lamp --- */
        .lamp-container {
          position: relative;
          display: flex;
          justify-content: center;
          align-items: center;
          height: 180px;
          margin-bottom: 20px;
          z-index: 1;
        }

        .lamp-bezel {
          width: 160px;
          height: 160px;
          border-radius: 50%;
          background: #222;
          display: flex;
          justify-content: center;
          align-items: center;
          box-shadow: 
            inset 2px 2px 5px rgba(255,255,255,0.1),
            inset -5px -5px 10px rgba(0,0,0,0.8),
            5px 10px 20px rgba(0,0,0,0.4);
          position: relative;
          z-index: 2;
        }

        .lamp-lens {
          width: 130px;
          height: 130px;
          border-radius: 50%;
          transition: all 0.4s ease;
          position: relative;
        }

        .lamp-lens.off {
          background: radial-gradient(circle at 40% 40%, #3a3a3a, #111);
          box-shadow: inset 5px 5px 15px rgba(0,0,0,0.8);
        }

        .lamp-lens.on {
          /* Opaque gradient: White center fading to color. Removes dark center and texture. */
          background: radial-gradient(circle, #fff 0%, var(--color-lit) 100%);
          /* Smooth glow */
          box-shadow: 
            0 0 30px var(--color-lit),
            0 0 60px var(--color-lit); 
          opacity: var(--glow-opacity);
        }

        /* Ambient light hitting the casing below the lamp */
        .ambient-glow {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 300px;
          height: 300px;
          border-radius: 50%;
          background: radial-gradient(circle, var(--color-lit) 0%, transparent 65%);
          opacity: calc(var(--glow-opacity) * 0.12);
          pointer-events: none;
          z-index: 0;
          transition: opacity 0.4s ease;
        }

        .controls-area {
            position: relative;
            z-index: 2;
        }

        .power-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 20px;
            padding: 0 10px;
        }

        .label {
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 1px;
            color: #555;
        }

        .power-btn {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: #1a1a1a;
            border: none;
            color: #444;
            display: flex;
            justify-content: center;
            align-items: center;
            box-shadow: 
                inset 2px 2px 5px rgba(0,0,0,0.5),
                inset -1px -1px 2px rgba(255,255,255,0.05),
                0 0 0 1px #222;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        .power-btn:hover { color: #888; }
        .power-btn.active {
            color: #fff;
            box-shadow: 
                0 0 15px rgba(255,255,255,0.1),
                inset 2px 2px 5px rgba(0,0,0,0.5);
            background: #252525;
        }
        .power-btn svg { filter: drop-shadow(0 0 2px rgba(255,255,255,0.3)); }
        
        .sliders {
            background: #222;
            padding: 25px 20px; /* Increased padding for touch friendliness */
            border-radius: 16px;
            box-shadow: inset 2px 2px 5px rgba(0,0,0,0.5);
            margin-bottom: 20px;
            border: 1px solid #2a2a2a;
        }

        .slider-group {
            display: flex;
            align-items: center;
            margin-bottom: 25px; /* Increased spacing between sliders */
        }
        .slider-group:last-child { margin-bottom: 0; }

        .slider-label {
            width: 20px;
            font-size: 12px;
            font-weight: 700;
            color: #666;
            margin-right: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .slider-label span { display: block; }
        .slider-label .value { 
            font-size: 8px; 
            margin-top: 2px; 
            font-family: monospace; 
            opacity: 0.7; 
        }

        .range-wrapper {
            flex: 1;
            position: relative;
            height: 40px; /* Tall touch target */
            display: flex;
            align-items: center;
            margin-right: 5px;
        }

        input[type=range] {
            -webkit-appearance: none;
            width: 100%;
            height: 100%; /* Full height of wrapper */
            background: transparent;
            cursor: pointer;
            touch-action: none; /* Prevent page scrolling while dragging */
        }
        input[type=range]:focus { outline: none; }

        input[type=range]::-webkit-slider-runnable-track {
            width: 100%;
            height: 10px; /* Thicker track */
            cursor: pointer;
            background: #111;
            border-radius: 5px;
            box-shadow: inset 1px 1px 3px rgba(0,0,0,0.8);
            border: 1px solid #333;
        }

        input[type=range]::-webkit-slider-thumb {
            height: 28px; /* Larger knob */
            width: 28px;
            border-radius: 50%;
            background: #e0e0e0;
            cursor: pointer;
            -webkit-appearance: none;
            margin-top: -10px; /* Centers the thumb on the track */
            box-shadow: 
                0 2px 5px rgba(0,0,0,0.6),
                inset 0 -2px 4px rgba(0,0,0,0.2);
            border: 1px solid #888;
            transition: transform 0.1s, background 0.2s, box-shadow 0.2s;
        }

        /* Active styling for better feedback */
        .red-track input[type=range]::-webkit-slider-thumb:active { 
            background: #ff5252; 
            box-shadow: 0 0 12px rgba(255, 82, 82, 0.6); 
            transform: scale(1.15); 
        }
        .green-track input[type=range]::-webkit-slider-thumb:active { 
            background: #69f0ae; 
            box-shadow: 0 0 12px rgba(105, 240, 174, 0.6); 
            transform: scale(1.15); 
        }
        .blue-track input[type=range]::-webkit-slider-thumb:active { 
            background: #448aff; 
            box-shadow: 0 0 12px rgba(68, 138, 255, 0.6); 
            transform: scale(1.15); 
        }
        .bright-track input[type=range]::-webkit-slider-thumb:active { 
            background: #ffd740; 
            box-shadow: 0 0 12px rgba(255, 215, 64, 0.6); 
            transform: scale(1.15); 
        }

        .brightness-group {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #2a2a2a;
        }
        .brightness-group .slider-label { width: auto; margin-right: 15px; align-items: flex-start;}

        .presets {
            display: flex;
            justify-content: space-between;
            padding: 0 5px;
        }
        .preset-btn {
            width: 30px;
            height: 30px;
            border-radius: 50%;
            border: 2px solid #222;
            cursor: pointer;
            transition: transform 0.2s, box-shadow 0.2s;
            box-shadow: 0 4px 6px rgba(0,0,0,0.3);
        }
        .preset-btn:hover {
            transform: scale(1.1);
            box-shadow: 0 0 10px currentColor;
        }
      `}</style>
    </div>
  );
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);