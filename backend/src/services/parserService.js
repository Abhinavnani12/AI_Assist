const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');

/**
 * Clean extracted text by removing redundant spacing, fixing line breaks, and sanitizing.
 */
function cleanText(text) {
  if (!text) return '';
  return text
    .replace(/\r\n/g, '\n') // Normalize line endings
    .replace(/\r/g, '\n')
    .replace(/\t/g, ' ')    // Replace tabs with spaces
    .replace(/ +/g, ' ')     // Collapse multiple spaces
    .replace(/\n\s*\n+/g, '\n\n') // Collapse multiple newlines
    .trim();
}

/**
 * Extracts and cleans text from file buffers based on file extensions.
 */
async function parseFile(buffer, fileExtension) {
  const ext = fileExtension.toLowerCase().replace('.', '');
  let rawText = '';

  try {
    switch (ext) {
      case 'pdf':
        const pdfData = await pdfParse(buffer);
        rawText = pdfData.text;
        break;

      case 'docx':
        const docxResult = await mammoth.extractRawText({ buffer });
        rawText = docxResult.value;
        break;

      case 'txt':
        rawText = buffer.toString('utf8');
        break;

      default:
        throw new Error(`Unsupported file type: .${ext}`);
    }

    return cleanText(rawText);
  } catch (error) {
    console.error(`Error parsing .${ext} file:`, error.message);
    throw new Error(`Failed to parse document content: ${error.message}`);
  }
}

module.exports = {
  parseFile,
  cleanText
};
