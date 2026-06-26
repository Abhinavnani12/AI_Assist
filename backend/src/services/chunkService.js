require('dotenv').config();

// Load settings from .env with fallbacks
const DEFAULT_CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE || '1000');
const DEFAULT_CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP || '200');

/**
 * Splits text into overlapping chunks, attempting to break at word boundaries.
 * 
 * @param {string} text - Cleaned raw text.
 * @param {object} docMetadata - Document name, id, type, etc.
 * @returns {Array} List of chunks with metadata and text.
 */
function chunkText(text, docMetadata = {}) {
  if (!text) return [];

  const chunks = [];
  const chunkSize = DEFAULT_CHUNK_SIZE;
  const chunkOverlap = DEFAULT_CHUNK_OVERLAP;

  let start = 0;
  let chunkIndex = 0;
  const textLength = text.length;

  while (start < textLength) {
    let end = start + chunkSize;

    // If we're not at the end of the text, look back to find a clean break (space/newline)
    if (end < textLength) {
      // Look back up to 100 characters for a space, newline, or punctuation
      const lookbackLimit = Math.min(100, chunkSize - chunkOverlap);
      let boundaryIndex = -1;

      for (let i = 0; i < lookbackLimit; i++) {
        const char = text[end - i];
        if (char === '\n' || char === '.' || char === ' ' || char === '?' || char === '!') {
          boundaryIndex = end - i;
          break;
        }
      }

      if (boundaryIndex !== -1) {
        end = boundaryIndex + 1; // Include the separator
      }
    } else {
      end = textLength;
    }

    const chunkText = text.substring(start, end).trim();

    if (chunkText.length > 0) {
      chunks.push({
        chunkText,
        chunkIndex,
        metadata: {
          documentName: docMetadata.document_name,
          documentType: docMetadata.document_type,
          section: `Section ${chunkIndex + 1}`,
          charCount: chunkText.length,
          startChar: start,
          endChar: end
        }
      });
      chunkIndex++;
    }

    // If we've reached the end of the text, break to prevent infinite loops
    if (end === textLength) {
      break;
    }

    // Set start point for next chunk considering overlap
    start = end - chunkOverlap;
    
    // Safety check to prevent infinite loops
    if (start >= end) {
      start = end; // Force advancement
    }
  }

  return chunks;
}

module.exports = {
  chunkText
};
