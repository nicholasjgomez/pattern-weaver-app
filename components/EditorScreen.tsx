import React, { useState, useEffect, useRef, useCallback } from 'react';
import { generatePdf } from '../services/pdfService';
import { getCrossStitchInstructions } from '../services/geminiService';
import Spinner from './Spinner';
import { DownloadIcon, CircleIcon, SquareIcon, CloseIcon } from './Icons';
import { DmcColor } from '../types';

interface EditorScreenProps {
  imageFile: File;
  onStartOver: () => void;
}

type FillShape = 'circle' | 'square';

const DMC_COLORS: DmcColor[] = [
  { name: 'Red', dmc: '#321', hex: '#DE313A' },
  { name: 'Bright Orange', dmc: '#608', hex: '#FF6C00' },
  { name: 'Dark Lemon', dmc: '#444', hex: '#FFBF00' },
  { name: 'Green', dmc: '#699', hex: '#008848' },
  { name: 'Dark Delft Blue', dmc: '#798', hex: '#40548B' },
  { name: 'Black', dmc: '#310', hex: '#000000' },
];

const EditorScreen: React.FC<EditorScreenProps> = ({ imageFile, onStartOver }) => {
  const [gridSize, setGridSize] = useState(32);
  const [threshold, setThreshold] = useState(128);
  const [fillShape, setFillShape] = useState<FillShape>('circle');
  const [outlineOffset, setOutlineOffset] = useState(0);
  const [selectedColor, setSelectedColor] = useState(DMC_COLORS[5]);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Preparing image...');
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const patternCanvasRef = useRef<HTMLCanvasElement>(null);
  const imageRef = useRef<HTMLImageElement>(new Image());
  const canvasContainerRef = useRef<HTMLDivElement>(null);


  const generatePattern = useCallback((image: HTMLImageElement, currentGridSize: number, currentThreshold: number) => {
    setLoading(true);
    setLoadingMessage('Generating pattern...');
    
    requestAnimationFrame(() => {
      const canvas = patternCanvasRef.current;
      if (!canvas) {
        setLoading(false);
        return;
      }

      const aspectRatio = image.width / image.height;
      const canvasWidth = canvasContainerRef.current?.clientWidth || 500;
      canvas.width = canvasWidth;
      canvas.height = canvasWidth / aspectRatio;
      
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const stitchesX = currentGridSize;
      const stitchesY = Math.floor(currentGridSize / aspectRatio);
      
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = stitchesX;
      smallCanvas.height = stitchesY;
      const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
      if (!smallCtx) return;

      smallCtx.imageSmoothingEnabled = true;
      smallCtx.imageSmoothingQuality = 'high';
      smallCtx.drawImage(image, 0, 0, stitchesX, stitchesY);

      const imageData = smallCtx.getImageData(0, 0, stitchesX, stitchesY).data;
      
      const stitchGrid: boolean[][] = Array.from({ length: stitchesY }, () => Array(stitchesX).fill(false));
      for (let y = 0; y < stitchesY; y++) {
        for (let x = 0; x < stitchesX; x++) {
          const i = (y * stitchesX + x) * 4;
          const r = imageData[i];
          const g = imageData[i + 1];
          const b = imageData[i + 2];
          const a = imageData[i + 3];
          const gray = r * 0.299 + g * 0.587 + b * 0.114;
          if (a > 128 && gray < currentThreshold) {
            stitchGrid[y][x] = true;
          }
        }
      }
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const stitchWidth = canvas.width / stitchesX;
      const stitchHeight = canvas.height / stitchesY;
      
      if (outlineOffset > 0) {
        const backgroundGrid = getBackgroundGrid(stitchGrid, stitchesX, stitchesY);
        const contourPaths = traceAndSimplifyContours(stitchGrid, backgroundGrid, stitchesX, stitchesY);

        ctx.strokeStyle = selectedColor.hex;
        ctx.lineWidth = 1; 

        contourPaths.forEach(path => {
          if (path.length < 2) return;
          const p = new Path2D();
          for(let i = 0; i < path.length; i++) {
              const [x, y] = path[i];
              const [nx, ny] = path[(i + 1) % path.length];
              const dx = nx - x;
              const dy = ny - y;
              const normal = { x: -dy, y: dx }; // Normalized vector is not needed, just direction
              const startX = x * stitchWidth + (dx !== 0 ? stitchWidth / 2 : (normal.x > 0 ? stitchWidth : 0));
              const startY = y * stitchHeight + (dy !== 0 ? stitchHeight / 2 : (normal.y > 0 ? stitchHeight : 0));
              const midX = (x + nx) / 2 * stitchWidth + normal.x * outlineOffset;
              const midY = (y + ny) / 2 * stitchHeight + normal.y * outlineOffset;
              if (i === 0) p.moveTo(midX, midY);
              else p.lineTo(midX, midY);
          }
          p.closePath();
          ctx.stroke(p);
        });
      }
      
      ctx.fillStyle = selectedColor.hex;
      const stitchSize = Math.min(stitchWidth, stitchHeight);
      const circleRadius = stitchSize / 3.0;
      const squareSize = stitchSize * 2 / 3.0;

      for (let y = 0; y < stitchesY; y++) {
        for (let x = 0; x < stitchesX; x++) {
          if (stitchGrid[y][x]) {
            if (fillShape === 'circle') {
              ctx.beginPath();
              ctx.arc(x * stitchWidth + stitchWidth / 2, y * stitchHeight + stitchHeight / 2, circleRadius, 0, 2 * Math.PI, false);
              ctx.fill();
            } else {
              const rectX = x * stitchWidth + (stitchWidth - squareSize) / 2;
              const rectY = y * stitchHeight + (stitchHeight - squareSize) / 2;
              ctx.fillRect(rectX, rectY, squareSize, squareSize);
            }
          }
        }
      }
      
      setLoading(false);
    });
  }, [fillShape, outlineOffset, selectedColor]);

  useEffect(() => {
    setLoading(true);
    setLoadingMessage('Preparing image...');
    setIsImageLoaded(false);

    const img = imageRef.current;
    let objectUrl: string | null = null;

    const handleImageLoad = () => {
        setIsImageLoaded(true);
    };

    img.addEventListener('load', handleImageLoad);
    img.onerror = () => {
        alert("Failed to load image.");
        setLoading(false);
    };

    if (imageFile) {
        objectUrl = URL.createObjectURL(imageFile);
        img.src = objectUrl;
    }

    return () => {
        img.removeEventListener('load', handleImageLoad);
        img.onerror = null;
        img.src = '';
        if (objectUrl) {
            URL.revokeObjectURL(objectUrl);
        }
    };
}, [imageFile]);


  useEffect(() => {
    if (isImageLoaded && imageRef.current.complete) {
      generatePattern(imageRef.current, gridSize, threshold);
    }
  }, [isImageLoaded, gridSize, threshold, generatePattern]);

   useEffect(() => {
    const handleResize = () => {
       if (isImageLoaded && imageRef.current.complete) {
            generatePattern(imageRef.current, gridSize, threshold);
        }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isImageLoaded, gridSize, threshold, generatePattern]);

  const handleDownloadPdfWithInstructions = async () => {
    if (patternCanvasRef.current && imageRef.current.complete) {
      setLoading(true);

      const savedThreadCount = localStorage.getItem('settings:threadCount');
      const threadCount = savedThreadCount ? JSON.parse(savedThreadCount) : '14-count';

      const image = imageRef.current;
      const aspectRatio = image.width / image.height;
      const stitchesX = gridSize;
      const stitchesY = Math.floor(gridSize / aspectRatio);

      setLoadingMessage('Generating instructions...');
      let instructions = 'Failed to generate instructions.';
      try {
        instructions = await getCrossStitchInstructions(
            stitchesX, 
            stitchesY, 
            threadCount,
            selectedColor.name,
            selectedColor.dmc
        );
      } catch (e) {
        console.error(e);
        alert('There was an issue generating the stitching instructions. The PDF will be created without them.');
      }
      
      setLoadingMessage('Creating PDF...');
      await generatePdf(patternCanvasRef.current, instructions, stitchesX, stitchesY);
      setLoading(false);
    }
  };
  
  const handleDownloadPdfWithoutInstructions = async () => {
    if (patternCanvasRef.current && imageRef.current.complete) {
        setLoading(true);
        setLoadingMessage('Creating PDF...');
        const image = imageRef.current;
        const aspectRatio = image.width / image.height;
        const stitchesX = gridSize;
        const stitchesY = Math.floor(gridSize / aspectRatio);
        await generatePdf(patternCanvasRef.current, '', stitchesX, stitchesY);
        setLoading(false);
    }
  };
  
  const handleDownloadSvg = () => {
    if (!isImageLoaded || !imageRef.current.complete || !patternCanvasRef.current) {
        alert("Pattern not ready to be downloaded.");
        return;
    }

    const image = imageRef.current;
    
    const aspectRatio = image.width / image.height;
    const svgWidth = 1000; // Generate a larger, high-quality SVG
    const svgHeight = 1000 / aspectRatio;

    const stitchesX = gridSize;
    const stitchesY = Math.floor(gridSize / aspectRatio);

    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = stitchesX;
    smallCanvas.height = stitchesY;
    const smallCtx = smallCanvas.getContext('2d', { willReadFrequently: true });
    if (!smallCtx) return;

    smallCtx.imageSmoothingEnabled = true;
    smallCtx.imageSmoothingQuality = 'high';
    smallCtx.drawImage(image, 0, 0, stitchesX, stitchesY);
    const imageData = smallCtx.getImageData(0, 0, stitchesX, stitchesY).data;
    
    const stitchGrid: boolean[][] = Array.from({ length: stitchesY }, () => Array(stitchesX).fill(false));
    for (let y = 0; y < stitchesY; y++) {
      for (let x = 0; x < stitchesX; x++) {
        const i = (y * stitchesX + x) * 4;
        const gray = imageData[i] * 0.299 + imageData[i + 1] * 0.587 + imageData[i + 2] * 0.114;
        const alpha = imageData[i + 3];
        if (alpha > 128 && gray < threshold) {
          stitchGrid[y][x] = true;
        }
      }
    }
    
    const stitchWidth = svgWidth / stitchesX;
    const stitchHeight = svgHeight / stitchesY;
    
    let svgParts: string[] = [`<svg width="${svgWidth}" height="${svgHeight}" xmlns="http://www.w3.org/2000/svg" style="background-color: #f8fafc;">`];

    if (outlineOffset > 0) {
      const backgroundGrid = getBackgroundGrid(stitchGrid, stitchesX, stitchesY);
      const contourPaths = traceAndSimplifyContours(stitchGrid, backgroundGrid, stitchesX, stitchesY);
      
      contourPaths.forEach(path => {
          if (path.length < 2) return;
          let d = '';
          for (let i = 0; i < path.length; i++) {
              const [x, y] = path[i];
              const [nx, ny] = path[(i + 1) % path.length];
              const dx = nx - x;
              const dy = ny - y;
              const normal = { x: -dy, y: dx };
              const midX = (x + nx) / 2 * stitchWidth + normal.x * outlineOffset;
              const midY = (y + ny) / 2 * stitchHeight + normal.y * outlineOffset;
              if (i === 0) d += `M ${midX} ${midY}`;
              else d += ` L ${midX} ${midY}`;
          }
          d += ' Z';
          svgParts.push(`<path d="${d}" stroke="${selectedColor.hex}" stroke-width="1" fill="none" />`);
      });
    }

    const stitchSize = Math.min(stitchWidth, stitchHeight);
    const circleRadius = stitchSize / 3.0;
    const squareSize = stitchSize * 2 / 3.0;

    for (let y = 0; y < stitchesY; y++) {
        for (let x = 0; x < stitchesX; x++) {
            if (stitchGrid[y][x]) {
                if (fillShape === 'circle') {
                    const cx = x * stitchWidth + stitchWidth / 2;
                    const cy = y * stitchHeight + stitchHeight / 2;
                    svgParts.push(`<circle cx="${cx}" cy="${cy}" r="${circleRadius}" fill="${selectedColor.hex}" />`);
                } else {
                    const rectX = x * stitchWidth + (stitchWidth - squareSize) / 2;
                    const rectY = y * stitchHeight + (stitchHeight - squareSize) / 2;
                    svgParts.push(`<rect x="${rectX}" y="${rectY}" width="${squareSize}" height="${squareSize}" fill="${selectedColor.hex}" />`);
                }
            }
        }
    }
    
    svgParts.push('</svg>');
    const svgString = svgParts.join('');

    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'pattern-weaver-pattern.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
};


  return (
    <div className="w-full">
      {loading && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-50">
          <Spinner />
          <p className="mt-4 text-slate-600 font-semibold">{loadingMessage}</p>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left Column: Canvas Preview */}
        <div className="w-full rounded-xl bg-gray-200" ref={canvasContainerRef}>
          <canvas ref={patternCanvasRef} className="w-full h-auto rounded-xl shadow-lg"/>
        </div>

        {/* Right Column: Controls */}
        <div className="flex flex-col space-y-6">
          <div className="p-6 bg-white rounded-xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Customize Your Pattern</h2>
            <div className="space-y-4">
              <div>
                <label htmlFor="gridSize" className="block text-sm font-medium text-slate-700">Stitch Count (width): <span className="font-bold">{gridSize}</span></label>
                <input id="gridSize" type="range" min="16" max="100" value={gridSize} onChange={e => setGridSize(Number(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500" />
              </div>
              <div>
                <label htmlFor="threshold" className="block text-sm font-medium text-slate-700">Silhouette Threshold: <span className="font-bold">{threshold}</span></label>
                <input id="threshold" type="range" min="0" max="255" value={threshold} onChange={e => setThreshold(Number(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500" />
              </div>
              <div>
                <label htmlFor="outlineOffset" className="block text-sm font-medium text-slate-700">Outline Offset: <span className="font-bold">{outlineOffset}px</span></label>
                <input id="outlineOffset" type="range" min="0" max="10" value={outlineOffset} onChange={e => setOutlineOffset(Number(e.target.value))} className="w-full h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Fill Shape</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setFillShape('circle')}
                    className={`flex items-center justify-center gap-2 p-3 rounded-lg border font-semibold transition-colors ${
                      fillShape === 'circle'
                        ? 'bg-sky-500 border-sky-500 text-white shadow-sm'
                        : 'bg-white border-slate-300 text-slate-700 hover:border-sky-500'
                    }`}
                  >
                    <CircleIcon className="w-5 h-5" />
                    <span>Circle</span>
                  </button>
                  <button
                    onClick={() => setFillShape('square')}
                    className={`flex items-center justify-center gap-2 p-3 rounded-lg border font-semibold transition-colors ${
                      fillShape === 'square'
                        ? 'bg-sky-500 border-sky-500 text-white shadow-sm'
                        : 'bg-white border-slate-300 text-slate-700 hover:border-sky-500'
                    }`}
                  >
                    <SquareIcon className="w-5 h-5" />
                    <span>Square</span>
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Thread Color</label>
                <div className="grid grid-cols-6 gap-2">
                  {DMC_COLORS.map((color) => (
                    <button
                      key={color.dmc}
                      onClick={() => setSelectedColor(color)}
                      className={`w-full h-10 rounded-lg border-2 transition-all ${
                        selectedColor.dmc === color.dmc
                          ? 'border-sky-500 ring-2 ring-sky-500 ring-offset-1'
                          : 'border-slate-300 hover:border-sky-400'
                      }`}
                      style={{ backgroundColor: color.hex }}
                      aria-label={`Select color ${color.name} ${color.dmc}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col space-y-3">
            <button
              onClick={handleDownloadPdfWithInstructions}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-sky-500 text-white font-semibold rounded-lg shadow-md hover:bg-sky-600 transition-all disabled:bg-sky-300"
            >
              <DownloadIcon className="w-5 h-5" />
              PDF (with Instructions)
            </button>
            <button
              onClick={handleDownloadPdfWithoutInstructions}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-slate-700 text-white font-semibold rounded-lg shadow-md hover:bg-slate-800 transition-all disabled:bg-slate-400"
            >
              <DownloadIcon className="w-5 h-5" />
              PDF (Pattern Only)
            </button>
            <button
              onClick={handleDownloadSvg}
              disabled={loading}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 bg-slate-700 text-white font-semibold rounded-lg shadow-md hover:bg-slate-800 transition-all disabled:bg-slate-400"
            >
              <DownloadIcon className="w-5 h-5" />
              Download SVG
            </button>
            <button
              onClick={onStartOver}
              className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-transparent text-slate-500 font-semibold rounded-lg hover:bg-slate-100 transition-all"
            >
                <CloseIcon className="w-4 h-4" />
                Start Over
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function getBackgroundGrid(stitchGrid: boolean[][], width: number, height: number): boolean[][] {
  const backgroundGrid = Array.from({ length: height }, () => Array(width).fill(false));
  const queue: [number, number][] = [];

  for (let y = 0; y < height; y++) {
    if (!stitchGrid[y][0]) { backgroundGrid[y][0] = true; queue.push([y, 0]); }
    if (width > 1 && !stitchGrid[y][width - 1]) { backgroundGrid[y][width - 1] = true; queue.push([y, width - 1]); }
  }
  for (let x = 0; x < width; x++) {
    if (!stitchGrid[0][x]) { backgroundGrid[0][x] = true; queue.push([0, x]); }
    if (height > 1 && !stitchGrid[height - 1][x]) { backgroundGrid[height - 1][x] = true; queue.push([height - 1, x]); }
  }

  while (queue.length > 0) {
    const [y, x] = queue.shift()!;
    const neighbors = [[y - 1, x], [y + 1, x], [y, x - 1], [y, x + 1]];
    for (const [ny, nx] of neighbors) {
      if (ny >= 0 && ny < height && nx >= 0 && nx < width && !backgroundGrid[ny][nx] && !stitchGrid[ny][nx]) {
        backgroundGrid[ny][nx] = true;
        queue.push([ny, nx]);
      }
    }
  }
  return backgroundGrid;
}

function traceAndSimplifyContours(stitchGrid: boolean[][], backgroundGrid: boolean[][], width: number, height: number): [number, number][][] {
    const horizontalEdges = new Set<string>();
    const verticalEdges = new Set<string>();

    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (stitchGrid[y][x]) {
                if (y === 0 || backgroundGrid[y - 1][x]) horizontalEdges.add(`${x},${y}`);
                if (y === height - 1 || backgroundGrid[y + 1][x]) horizontalEdges.add(`${x},${y + 1}`);
                if (x === 0 || backgroundGrid[y][x - 1]) verticalEdges.add(`${x},${y}`);
                if (x === width - 1 || backgroundGrid[y][x + 1]) verticalEdges.add(`${x + 1},${y}`);
            }
        }
    }

    const pointsToEdges = new Map<string, { p1: [number, number]; p2: [number, number] }[]>();
    const addEdgeToMap = (p1: [number, number], p2: [number, number]) => {
        const edge = { p1, p2 };
        const key1 = p1.join(',');
        const key2 = p2.join(',');
        if (!pointsToEdges.has(key1)) pointsToEdges.set(key1, []);
        if (!pointsToEdges.has(key2)) pointsToEdges.set(key2, []);
        pointsToEdges.get(key1)!.push(edge);
        pointsToEdges.get(key2)!.push(edge);
    };

    horizontalEdges.forEach(key => {
        const [x, y] = key.split(',').map(Number);
        addEdgeToMap([x, y], [x + 1, y]);
    });
    verticalEdges.forEach(key => {
        const [x, y] = key.split(',').map(Number);
        addEdgeToMap([x, y], [x, y + 1]);
    });
    
    const visitedPoints = new Set<string>();
    const allPaths: [number, number][][] = [];

    for (const startPointKey of pointsToEdges.keys()) {
        if (visitedPoints.has(startPointKey)) continue;

        let currentPointKey = startPointKey;
        const path: [number, number][] = [startPointKey.split(',').map(Number) as [number, number]];
        visitedPoints.add(currentPointKey);

        while (true) {
            const connectedEdges = pointsToEdges.get(currentPointKey) || [];
            let nextPoint: [number, number] | null = null;
            let nextPointKey: string | null = null;

            for (const edge of connectedEdges) {
                const p1Key = edge.p1.join(',');
                const p2Key = edge.p2.join(',');
                let candidateKey: string | null = null;
                if (p1Key === currentPointKey) candidateKey = p2Key;
                if (p2Key === currentPointKey) candidateKey = p1Key;
                
                if (candidateKey && !visitedPoints.has(candidateKey)) {
                     nextPointKey = candidateKey;
                     break;
                }
            }
            
            if(nextPointKey) {
                nextPoint = nextPointKey.split(',').map(Number) as [number, number];
                path.push(nextPoint);
                visitedPoints.add(nextPointKey);
                currentPointKey = nextPointKey;
            } else {
                 // Check if it's a closed loop
                const firstPointKey = path[0].join(',');
                const lastPointEdges = pointsToEdges.get(currentPointKey) || [];
                const isClosed = lastPointEdges.some(edge => edge.p1.join(',') === firstPointKey || edge.p2.join(',') === firstPointKey);
                if (isClosed) {
                     // path.push(path[0]); // close the loop visually
                }
                break;
            }
        }
        if(path.length > 1) {
            allPaths.push(simplifyPath(path));
        }
    }
    return allPaths;
}

function simplifyPath(path: [number, number][]): [number, number][] {
    if (path.length < 3) return path;
    const simplified = [path[0]];
    for (let i = 1; i < path.length - 1; i++) {
        const p_prev = simplified[simplified.length - 1];
        const p_curr = path[i];
        const p_next = path[i + 1];
        const cross_product = (p_curr[1] - p_prev[1]) * (p_next[0] - p_curr[0]) - (p_curr[0] - p_prev[0]) * (p_next[1] - p_curr[1]);
        if (Math.abs(cross_product) > 1e-9) { 
            simplified.push(p_curr);
        }
    }
    simplified.push(path[path.length - 1]);
    if (simplified.length < 3) return simplified;

    const p_last = simplified[simplified.length - 1];
    const p_first = simplified[0];
    const p_second = simplified[1];
    const cross_product_start = (p_first[1] - p_last[1]) * (p_second[0] - p_first[0]) - (p_first[0] - p_last[0]) * (p_second[1] - p_first[1]);
    if (Math.abs(cross_product_start) < 1e-9) {
        simplified.shift();
    }
    
    // FIX: Corrected a typo in the variable name from `p_ penultimate` to `p_penultimate`.
    const p_penultimate = simplified[simplified.length - 2];
    const p_final = simplified[simplified.length - 1];
    const p_initial = simplified[0];
    const cross_product_end = (p_final[1] - p_penultimate[1]) * (p_initial[0] - p_final[0]) - (p_final[0] - p_penultimate[0]) * (p_initial[1] - p_final[1]);
    if(Math.abs(cross_product_end) < 1e-9) {
        simplified.pop();
    }

    return simplified;
}

export default EditorScreen;
