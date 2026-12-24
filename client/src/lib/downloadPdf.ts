// Direct PDF download without the Android print spooler (which crashes
// the bundled app on Save-as-PDF). Renders each .qcr-sheet to a canvas
// and assembles an A4 landscape PDF, then hands it to the native bridge
// (Downloads folder) or a normal browser download.
export async function downloadSheetsPdf(filename: string): Promise<number> {
  const sheets = Array.from(document.querySelectorAll<HTMLElement>(".qcr-sheet"));
  if (sheets.length === 0) throw new Error("No sheets to download");
  const html2canvas = (window as any).html2canvas;
  const JsPDF = (window as any).jspdf?.jsPDF;
  if (!html2canvas || !JsPDF) throw new Error("PDF library not loaded");
  const pdf = new JsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageW = 297, pageH = 210, margin = 8;

  for (let i = 0; i < sheets.length; i++) {
    const sheet = sheets[i];
    const wrapper = sheet.parentElement;
    const wasHidden = wrapper?.classList.contains("hidden");
    if (wasHidden) wrapper!.classList.remove("hidden");
    const prevWidth = sheet.style.width;
    sheet.style.width = "1100px";
    try {
      const canvas = await html2canvas(sheet, {
        scale: 1.6,
        backgroundColor: "#ffffff",
        logging: false,
        useCORS: true,
      });
      const img = canvas.toDataURL("image/jpeg", 0.92);
      const ratio = canvas.height / canvas.width;
      let w = pageW - margin * 2;
      let h = w * ratio;
      if (h > pageH - margin * 2) {
        h = pageH - margin * 2;
        w = h / ratio;
      }
      if (i > 0) pdf.addPage();
      pdf.addImage(img, "JPEG", (pageW - w) / 2, margin, w, h);
    } finally {
      sheet.style.width = prevWidth;
      if (wasHidden) wrapper!.classList.add("hidden");
    }
  }

  const bridge = (window as any).RDxShare;
  if (bridge && bridge.savePdf) {
    const b64 = pdf.output("datauristring").split(",")[1];
    bridge.savePdf(b64, filename);
  } else {
    pdf.save(filename);
  }
  return sheets.length;
}
