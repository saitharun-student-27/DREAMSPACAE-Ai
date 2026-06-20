import { jsPDF } from 'jspdf';

/**
 * Helper to convert an image URL or Blob to a Base64 Data URL.
 */
export async function getBase64FromUrl(url) {
  try {
    // If it's already a base64 string, return it
    if (url.startsWith('data:')) return url;
    
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Error converting image to base64:", error);
    return null; // Return null so PDF doesn't crash if image fetch fails
  }
}

/**
 * Exports the complete dream analysis report to a premium, styled PDF.
 */
export async function exportToPDF(dream) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  
  // Custom design helpers
  const drawBackground = () => {
    // Solid deep space indigo background
    doc.setFillColor(3, 2, 14);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    
    // Draw neon cyan top line, neon purple bottom line
    doc.setDrawColor(0, 242, 254);
    doc.setLineWidth(0.5);
    doc.line(10, 10, pageWidth - 10, 10);
    
    doc.setDrawColor(106, 13, 173);
    doc.line(10, pageHeight - 10, pageWidth - 10, pageHeight - 10);
    
    // Footer text
    doc.setFont("Helvetica", "italic");
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text("DreamScape AI - Decoding the Ethereal Cosmos", pageWidth / 2, pageHeight - 5, { align: "center" });
  };
  
  // --- PAGE 1: TITLE & COVER ART ---
  drawBackground();
  
  // Title
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(0, 242, 254); // Neon Cyan
  doc.text(dream.title || "A Cosmic Dream", pageWidth / 2, 35, { align: "center" });
  
  // Date
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(148, 163, 184); // Slate Light
  const dateStr = new Date(dream.date || Date.now()).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
  });
  doc.text(dateStr, pageWidth / 2, 45, { align: "center" });
  
  // Artwork Header
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(255, 8, 68); // Pink highlight
  doc.text("CINEMATIC ARTWORK", pageWidth / 2, 60, { align: "center" });
  
  // Embed Generated Artwork or Uploaded Image
  let artBase64 = null;
  if (dream.artworkUrl) {
    artBase64 = await getBase64FromUrl(dream.artworkUrl);
  } else if (dream.uploadedImage) {
    artBase64 = dream.uploadedImage;
  }
  
  if (artBase64) {
    try {
      // Draw centered image with glowing purple border
      const imgWidth = 110;
      const imgHeight = 110;
      const x = (pageWidth - imgWidth) / 2;
      const y = 68;
      
      // Draw border rect
      doc.setDrawColor(106, 13, 173);
      doc.setLineWidth(1.5);
      doc.rect(x - 2, y - 2, imgWidth + 4, imgHeight + 4);
      
      doc.addImage(artBase64, 'JPEG', x, y, imgWidth, imgHeight);
    } catch (err) {
      console.error("PDF image insert error:", err);
      doc.setFontSize(10);
      doc.setTextColor(255, 255, 255);
      doc.text("[Image parsing failed or timed out]", pageWidth / 2, 100, { align: "center" });
    }
  } else {
    // Fallback: draw a beautiful star shape or placeholder text
    doc.setDrawColor(0, 242, 254);
    doc.setLineWidth(1);
    doc.rect(50, 80, 110, 80);
    doc.setFontSize(12);
    doc.setTextColor(255, 255, 255);
    doc.text("No artwork generated", pageWidth / 2, 120, { align: "center" });
  }
  
  // Image Prompt description at the bottom of Page 1
  if (dream.imagePrompt) {
    doc.setFont("Helvetica", "oblique");
    doc.setFontSize(9);
    doc.setTextColor(148, 163, 184);
    const splitPrompt = doc.splitTextToSize(`Prompt: "${dream.imagePrompt}"`, pageWidth - 40);
    doc.text(splitPrompt, 20, 195);
  }
  
  // --- PAGE 2: THE STORIES & EMOTIONS ---
  doc.addPage();
  drawBackground();
  
  // Story Section
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(0, 242, 254);
  doc.text("Poetic Dream Storytelling", 20, 30);
  
  doc.setFont("Helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(241, 245, 249);
  const storyParagraphs = (dream.story || "").split('\n\n');
  let currentY = 40;
  
  storyParagraphs.forEach(p => {
    const splitP = doc.splitTextToSize(p, pageWidth - 40);
    doc.text(splitP, 20, currentY);
    currentY += (splitP.length * 6) + 4;
  });
  
  // Emotions Gauge
  currentY = Math.max(currentY + 5, 140);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(106, 13, 173);
  doc.text("Emotional Diagnostics", 20, currentY);
  currentY += 10;
  
  if (dream.emotions) {
    doc.setFontSize(10);
    Object.entries(dream.emotions).forEach(([emotion, val]) => {
      // Draw progress bar
      doc.setTextColor(241, 245, 249);
      doc.setFont("Helvetica", "bold");
      doc.text(emotion.toUpperCase(), 20, currentY + 3);
      
      // Gray track background
      doc.setFillColor(30, 41, 59);
      doc.rect(70, currentY, 100, 4, 'F');
      
      // Color fill based on emotion type
      if (emotion === 'joy' || emotion === 'hope' || emotion === 'peace') {
        doc.setFillColor(0, 242, 254); // Cyan
      } else {
        doc.setFillColor(255, 8, 68); // Pink
      }
      const fillWidth = (val / 100) * 100;
      doc.rect(70, currentY, fillWidth, 4, 'F');
      
      // Percentage value text
      doc.setTextColor(148, 163, 184);
      doc.setFont("Helvetica", "normal");
      doc.text(`${val}%`, 175, currentY + 3);
      
      currentY += 8;
    });
    
    currentY += 4;
    doc.setFont("Helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(0, 242, 254);
    doc.text(`Overall Positivity Alignment: ${dream.positivityScore}%`, 20, currentY);
  }
  
  // --- PAGE 3: SYMBOLS, REFLECTION & AFFIRMATION ---
  doc.addPage();
  drawBackground();
  
  currentY = 30;
  // Symbols Section
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(0, 242, 254);
  doc.text("Archetypal Symbol Decryptions", 20, currentY);
  currentY += 10;
  
  if (dream.symbols && dream.symbols.length > 0) {
    dream.symbols.forEach(sym => {
      doc.setFont("Helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(255, 8, 68); // Symbol Name
      doc.text(`• ${sym.symbol}`, 20, currentY);
      
      doc.setFont("Helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(226, 232, 240);
      
      const splitMeaning = doc.splitTextToSize(sym.meaning, pageWidth - 45);
      doc.text(splitMeaning, 25, currentY + 5);
      
      currentY += (splitMeaning.length * 5) + 8;
    });
  } else {
    doc.setFont("Helvetica", "italic");
    doc.setFontSize(10);
    doc.setTextColor(148, 163, 184);
    doc.text("No clear symbols extracted by the cosmos.", 20, currentY);
    currentY += 15;
  }
  
  // Reflection Questions
  currentY = Math.max(currentY + 5, 140);
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(106, 13, 173);
  doc.text("Reflection Prompts", 20, currentY);
  currentY += 10;
  
  if (dream.reflectionQuestions && dream.reflectionQuestions.length > 0) {
    doc.setFont("Helvetica", "normal");
    doc.setFontSize(10.5);
    doc.setTextColor(241, 245, 249);
    
    dream.reflectionQuestions.forEach(q => {
      const splitQ = doc.splitTextToSize(`?  ${q}`, pageWidth - 40);
      doc.text(splitQ, 20, currentY);
      currentY += (splitQ.length * 5) + 6;
    });
  }
  
  // Affirmation
  currentY = Math.max(currentY + 10, 210);
  
  // Box for Affirmation
  doc.setFillColor(15, 12, 48);
  doc.setDrawColor(255, 8, 68);
  doc.setLineWidth(0.3);
  doc.roundedRect(18, currentY - 5, pageWidth - 36, 32, 4, 4, 'FD');
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(255, 8, 68);
  doc.text("COSMIC AFFIRMATION", pageWidth / 2, currentY + 3, { align: "center" });
  
  // We use italic font style to represent the signature font in standard PDF readers
  doc.setFont("Helvetica", "oblique");
  doc.setFontSize(13);
  doc.setTextColor(0, 242, 254);
  const splitAff = doc.splitTextToSize(dream.affirmation || "I am connected to the source.", pageWidth - 50);
  doc.text(splitAff, pageWidth / 2, currentY + 12, { align: "center" });
  
  // Save PDF
  const filename = `${dream.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_analysis.pdf`;
  doc.save(filename);
}

/**
 * Renders a high-resolution, collectible Dream Tarot Card as a PNG.
 */
export async function downloadDreamCardPNG(dream) {
  // Create virtual canvas
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  // Set high resolution card dimensions (aspect ratio 2:3)
  const width = 800;
  const height = 1200;
  canvas.width = width;
  canvas.height = height;
  
  // 1. Draw solid cosmic backdrop gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, '#02020a');
  bgGrad.addColorStop(0.5, '#0a0720');
  bgGrad.addColorStop(1, '#1d1245');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);
  
  // 2. Draw starfield on card
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  for (let i = 0; i < 150; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const size = Math.random() * 2;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  
  // 3. Draw ambient glows (top cyan, bottom magenta)
  const cyanGlow = ctx.createRadialGradient(width/2, 200, 50, width/2, 200, 350);
  cyanGlow.addColorStop(0, 'rgba(0, 242, 254, 0.15)');
  cyanGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cyanGlow;
  ctx.fillRect(0, 0, width, height);
  
  const purpleGlow = ctx.createRadialGradient(width/2, height - 200, 50, width/2, height - 200, 350);
  purpleGlow.addColorStop(0, 'rgba(255, 8, 68, 0.12)');
  purpleGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = purpleGlow;
  ctx.fillRect(0, 0, width, height);
  
  // 4. Draw double border (Apple Vision Pro meets Tarot border)
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(106, 13, 173, 0.5)'; // Dark purple
  ctx.strokeRect(20, 20, width - 40, height - 40);
  
  ctx.lineWidth = 2;
  const borderGrad = ctx.createLinearGradient(0, 0, width, height);
  borderGrad.addColorStop(0, '#00f2fe'); // Cyan
  borderGrad.addColorStop(0.5, '#6a0dad'); // Purple
  borderGrad.addColorStop(1, '#ff0844'); // Pink
  ctx.strokeStyle = borderGrad;
  ctx.strokeRect(30, 30, width - 60, height - 60);
  
  // 5. Draw Header
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'normal 14px "Space Grotesk", sans-serif';
  ctx.fillText("D R E A M S C A P E   A I", width / 2, 65);
  
  // 6. Draw main Artwork in the center
  const drawImageCenter = async () => {
    let artBase64 = null;
    if (dream.artworkUrl) {
      artBase64 = await getBase64FromUrl(dream.artworkUrl);
    } else if (dream.uploadedImage) {
      artBase64 = dream.uploadedImage;
    }
    
    return new Promise((resolve) => {
      if (artBase64) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          // Draw image
          const imgSize = 440;
          const x = (width - imgSize) / 2;
          const y = 200;
          
          // Image border
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(255,255,255,0.2)';
          ctx.strokeRect(x - 5, y - 5, imgSize + 10, imgSize + 10);
          
          // Clip to rounded border
          ctx.save();
          ctx.beginPath();
          ctx.rect(x, y, imgSize, imgSize);
          ctx.clip();
          ctx.drawImage(img, x, y, imgSize, imgSize);
          ctx.restore();
          resolve();
        };
        img.onerror = () => {
          drawFallbackOrb();
          resolve();
        };
        img.src = artBase64;
      } else {
        drawFallbackOrb();
        resolve();
      }
    });
  };
  
  const drawFallbackOrb = () => {
    // Ethereal sphere fallback
    const orbX = width / 2;
    const orbY = 420;
    const radius = 180;
    
    const orbGrad = ctx.createRadialGradient(orbX - 50, orbY - 50, 10, orbX, orbY, radius);
    orbGrad.addColorStop(0, '#ffffff');
    orbGrad.addColorStop(0.2, '#00f2fe');
    orbGrad.addColorStop(0.6, '#6a0dad');
    orbGrad.addColorStop(1, '#02020a');
    
    ctx.beginPath();
    ctx.arc(orbX, orbY, radius, 0, Math.PI * 2);
    ctx.fillStyle = orbGrad;
    ctx.fill();
    
    // Add outer glow ring
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.4)';
    ctx.stroke();
  };
  
  // Wait to load/draw the image
  await drawImageCenter();
  
  // 7. Draw Card Text Content
  
  // Title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 36px "Space Grotesk", sans-serif';
  ctx.fillText(dream.title || "Untitled Cosmos", width / 2, 720);
  
  // Main Emotion & Positivity Score
  const emotionStr = `EMOTION: ${(dream.mainEmotion || "peace").toUpperCase()}   |   ALIGNMENT: ${dream.positivityScore || 100}%`;
  ctx.fillStyle = '#ff0844';
  ctx.font = 'bold 12px "Space Grotesk", sans-serif';
  ctx.fillText(emotionStr, width / 2, 775);
  
  // Divider Line
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, 810);
  ctx.lineTo(width / 2 + 120, 810);
  ctx.strokeStyle = 'rgba(0, 242, 254, 0.3)';
  ctx.lineWidth = 1;
  ctx.stroke();
  
  // Story Snippet
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'normal 15px "Outfit", sans-serif';
  
  // Helper to wrap text
  const wrapText = (text, x, y, maxWidth, lineHeight) => {
    const words = text.split(' ');
    let line = '';
    let currentY = y;
    let linesDrawn = 0;
    
    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + ' ';
      let metrics = ctx.measureText(testLine);
      let testWidth = metrics.width;
      
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
        linesDrawn++;
        if (linesDrawn >= 4) {
          ctx.fillText("...", x, currentY);
          return;
        }
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
  };
  
  const snippet = dream.story || "A cosmic journey through your deepest subconscious realms.";
  wrapText(snippet, width / 2, 850, width - 160, 24);
  
  // 8. Draw Affirmation in cursive script (Rustic Roadway fallback Alex Brush)
  ctx.fillStyle = '#00f2fe';
  // Use Alex Brush or standard elegant cursive
  ctx.font = 'italic 32px "Alex Brush", "Rustic Roadway", "Playfair Display", Georgia, cursive';
  
  const aff = dream.affirmation ? `"${dream.affirmation}"` : '"I am aligned with the universe."';
  wrapText(aff, width / 2, 1020, width - 120, 36);
  
  // 9. Draw Footer Date
  const dateObj = new Date(dream.date || Date.now());
  const dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  ctx.fillStyle = '#64748b';
  ctx.font = 'normal 13px "Space Grotesk", sans-serif';
  ctx.fillText(`C A R D  N O.  ${dateObj.getTime().toString().slice(-4)}  •  ${dateStr.toUpperCase()}`, width / 2, 1140);
  
  // 10. Trigger Download
  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `${dream.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_card.png`;
  link.href = dataUrl;
  link.click();
}

/**
 * Copies a readable markdown interpretation to the user's clipboard.
 */
export function copyAnalysisToClipboard(dream) {
  const symbolList = dream.symbols 
    ? dream.symbols.map(s => `- **${s.symbol}**: ${s.meaning}`).join('\n') 
    : 'None';
    
  const questionsList = dream.reflectionQuestions 
    ? dream.reflectionQuestions.map(q => `- ${q}`).join('\n') 
    : 'None';

  const text = `🌌 DREAM INTERPRETATION REPORT: ${dream.title.toUpperCase()}
Date: ${new Date(dream.date).toLocaleDateString()}
Positivity Alignment: ${dream.positivityScore}%
Primary Emotion: ${dream.mainEmotion}

✨ THE STORY RETELLING:
${dream.story}

🗝️ ARCHETYPAL SYMBOLS:
${symbolList}

📊 EMOTIONAL BREAKDOWN:
- Joy: ${dream.emotions?.joy}%
- Curiosity: ${dream.emotions?.curiosity}%
- Peace: ${dream.emotions?.peace}%
- Fear: ${dream.emotions?.fear}%
- Hope: ${dream.emotions?.hope}%
- Anxiety: ${dream.emotions?.anxiety}%

💭 REFLECTION PROMPTS:
${questionsList}

🌌 COSMIC AFFIRMATION:
"${dream.affirmation}"

🎨 ARTWORK PROMPT:
"${dream.imagePrompt}"

Generated via DreamScape AI.`;

  navigator.clipboard.writeText(text);
}
