import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Point pdf.js worker to a CDN to avoid local build/Vite config issues
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export async function extractTextFromFile(file: File): Promise<{ text?: string, inlineData?: { data: string, mimeType: string } }> {
  try {
    if (file.type === 'text/plain') {
      const text = await file.text();
      return { text };
    } 
    
    if (file.name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      return { text: result.value };
    } 
    
    if (file.type === 'application/pdf') {
       // We can extract text via pdfjs or fallback to inlineData 
       try {
         const arrayBuffer = await file.arrayBuffer();
         const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
         let fullText = '';
         for (let i = 1; i <= pdf.numPages; i++) {
           const page = await pdf.getPage(i);
           const textContent = await page.getTextContent();
           fullText += textContent.items.map((item: any) => item.str).join(' ') + '\n';
         }
         return { text: fullText };
       } catch (pdfErr) {
         console.warn("Failed to extract PDF text natively, falling back to Gemini Vision", pdfErr);
         const base64Str = await fileToBase64(file);
         return { inlineData: { data: base64Str, mimeType: file.type } };
       }
    } 
    
    if (file.type.startsWith('image/')) {
      const base64Str = await fileToBase64(file);
      return { inlineData: { data: base64Str, mimeType: file.type } };
    }

    // Fallback for an unrecognized type
    const base64Str = await fileToBase64(file);
    return { inlineData: { data: base64Str, mimeType: file.type } };

  } catch (err) {
    console.error("Error reading file:", err);
    throw new Error("Could not process the attached file.");
  }
}
