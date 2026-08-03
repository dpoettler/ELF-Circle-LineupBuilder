import { DAYS } from '../utils/constants.js';
import { renderExportTimeline } from './timeline.js';

/**
 * Initialize export buttons
 * @param {Function} getDay - returns current selected day key
 * @param {Function} getLineup - returns current lineup data
 */
export function initExport(getDay, getLineup) {
  const pngBtn = document.getElementById('export-png-btn');
  const pdfBtn = document.getElementById('export-pdf-btn');

  pngBtn.addEventListener('click', async () => {
    await exportAs('png', getDay(), getLineup());
  });

  pdfBtn.addEventListener('click', async () => {
    await exportAs('pdf', getDay(), getLineup());
  });
}

async function exportAs(format, dayKey, lineup) {
  const dayConfig = DAYS.find(d => d.key === dayKey);
  const dayData = lineup?.[dayKey];

  if (!dayData || !dayData.stages || dayData.stages.length === 0) {
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { message: 'Nothing to export - add stages and artists first', type: 'info' }
    }));
    return;
  }

  // Show loading toast
  window.dispatchEvent(new CustomEvent('toast', {
    detail: { message: 'Generating export...', type: 'info' }
  }));

  // Dynamically import html2canvas and jspdf
  const [html2canvasModule, jsPDFModule] = await Promise.all([
    import('https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.esm.js'),
    format === 'pdf'
      ? import('https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js').then(() => window.jspdf)
      : Promise.resolve(null)
  ]);

  const html2canvas = html2canvasModule.default;

  // Render export timeline
  const exportEl = renderExportTimeline(dayKey, dayConfig.label, dayData);

  // Wait a bit for images to load
  await new Promise(resolve => setTimeout(resolve, 500));

  try {
    const canvas = await html2canvas(exportEl, {
      backgroundColor: '#07070f',
      scale: 2,
      useCORS: true,
      allowTaint: true,
      logging: false
    });

    if (format === 'png') {
      // Download as PNG using Blob to avoid data URL size limits
      canvas.toBlob((blob) => {
        if (!blob) throw new Error('Failed to create image blob');
        const link = document.createElement('a');
        link.download = `electric-love-2027-${dayKey}.png`;
        link.href = URL.createObjectURL(blob);
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      }, 'image/png');
    } else if (format === 'pdf') {
      // Download as PDF
      const { jsPDF } = jsPDFModule || window.jspdf;
      // Use JPEG to reduce memory/string size for huge canvases
      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;

      // A4 landscape (or scaled to fit canvas proportions)
      const pdf = new jsPDF({
        orientation: imgWidth > imgHeight ? 'landscape' : 'portrait',
        unit: 'px',
        format: [imgWidth / 2, imgHeight / 2]
      });

      pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth / 2, imgHeight / 2);
      pdf.save(`electric-love-2027-${dayKey}.pdf`);
    }

    window.dispatchEvent(new CustomEvent('toast', {
      detail: { message: `Exported as ${format.toUpperCase()} successfully!`, type: 'success' }
    }));
  } catch (err) {
    console.error('Export error:', err);
    window.dispatchEvent(new CustomEvent('toast', {
      detail: { message: `Export failed: ${err.message}`, type: 'error' }
    }));
  } finally {
    // Clean up
    if (exportEl && exportEl.parentNode) {
      exportEl.parentNode.removeChild(exportEl);
    }
  }
}
