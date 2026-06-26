const db = require('../config/db');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const parserService = require('../services/parserService');
const chunkService = require('../services/chunkService');
const aiService = require('../services/aiService');
const crypto = require('crypto');

/**
 * Helper to run the text extraction, chunking, and embedding generation
 */
async function processDocumentInternal(documentId) {
  try {
    // 1. Get document details
    const docs = await db.query('SELECT * FROM documents WHERE id = ?', [documentId]);
    if (docs.length === 0) {
      console.error(`Process error: Document ${documentId} not found.`);
      return;
    }

    const doc = docs[0];

    // Update status to 'processing'
    await db.execute('UPDATE documents SET processing_status = ? WHERE id = ?', ['processing', documentId]);

    // 2. Read file from disk
    const filePath = doc.file_path;
    if (!fs.existsSync(filePath)) {
      throw new Error(`File not found on disk at: ${filePath}`);
    }
    const fileBuffer = fs.readFileSync(filePath);

    // 3. Extract text
    const rawText = await parserService.parseFile(fileBuffer, doc.document_type);
    if (!rawText || rawText.trim().length === 0) {
      throw new Error('Extracted text is empty.');
    }

    await db.execute(
      'UPDATE documents SET raw_content = ?, content_hash = ?, file_size = ? WHERE id = ?',
      [rawText, crypto.createHash('sha256').update(rawText).digest('hex'), fileBuffer.length, documentId]
    );

    // 4. Create chunks
    const chunks = chunkService.chunkText(rawText, doc);
    
    // Clear any existing chunks for this document (if reprocessing)
    await db.execute('DELETE FROM document_chunks WHERE document_id = ?', [documentId]);

    // 5. Generate embeddings and save chunks
    for (const chunk of chunks) {
      const embedding = await aiService.getEmbedding(chunk.chunkText);
      const chunkId = uuidv4();

      await db.execute(
        'INSERT INTO document_chunks (id, document_id, chunk_text, chunk_index, metadata, embedding) VALUES (?, ?, ?, ?, ?, ?)',
        [
          chunkId,
          documentId,
          chunk.chunkText,
          chunk.chunkIndex,
          JSON.stringify(chunk.metadata),
          JSON.stringify(embedding)
        ]
      );
    }

    // 6. Complete processing
    await db.execute(
      'UPDATE documents SET processing_status = ?, total_chunks = ? WHERE id = ?',
      ['completed', chunks.length, documentId]
    );

    console.log(`Successfully processed document "${doc.document_name}" (${chunks.length} chunks).`);
  } catch (err) {
    console.error(`Failed processing document ${documentId}:`, err.message);
    await db.execute(
      'UPDATE documents SET processing_status = ?, total_chunks = 0 WHERE id = ?',
      ['failed', documentId]
    );
  }
}

/**
 * Handle document upload (Admin only)
 */
async function uploadDoc(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded. Please upload a PDF, DOCX, or TXT file.' });
  }

  const { originalname, path: filePath } = req.file;
  const userId = req.user.id;
  const ext = path.extname(originalname).toLowerCase().replace('.', '');

  try {
    const docId = uuidv4();

    // Insert document record in 'pending' state
    await db.execute(
      'INSERT INTO documents (id, document_name, document_type, mime_type, file_path, raw_content, uploaded_by, processing_status, total_chunks, file_size) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [docId, originalname, ext, req.file.mimetype, filePath, '', userId, 'pending', 0, req.file.size]
    );

    // Trigger processing asynchronously in the background
    processDocumentInternal(docId).catch(err => {
      console.error('Asynchronous doc processing error:', err);
    });

    res.status(201).json({
      message: 'Document uploaded successfully. Processing started in the background.',
      documentId: docId,
      documentName: originalname,
      status: 'pending'
    });
  } catch (err) {
    console.error('Upload document error:', err);
    // Attempt file cleanup on database insert failure
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    res.status(500).json({ error: 'Failed to record uploaded document.' });
  }
}

/**
 * Retrieve all documents (accessible by Admin & Employee)
 */
async function getDocs(req, res) {
  try {
    const documents = await db.query(
      `SELECT d.id, d.document_name, d.document_type, d.upload_date, d.processing_status, d.total_chunks, u.name as uploaded_by_name 
       FROM documents d
       LEFT JOIN users u ON d.uploaded_by = u.id
       ORDER BY d.upload_date DESC`
    );
    res.status(200).json({ documents });
  } catch (err) {
    console.error('Fetch documents error:', err);
    res.status(500).json({ error: 'Failed to fetch documents list.' });
  }
}

/**
 * Retrieve details for a single document (accessible by Admin & Employee)
 */
async function getDocById(req, res) {
  const { id } = req.params;

  try {
    const docs = await db.query(
      `SELECT d.id, d.document_name, d.document_type, d.upload_date, d.processing_status, d.total_chunks, u.name as uploaded_by_name 
       FROM documents d
       LEFT JOIN users u ON d.uploaded_by = u.id
       WHERE d.id = ?`,
      [id]
    );

    if (docs.length === 0) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    res.status(200).json({ document: docs[0] });
  } catch (err) {
    console.error('Fetch document by ID error:', err);
    res.status(500).json({ error: 'Failed to fetch document details.' });
  }
}

/**
 * Delete a document and its chunks (Admin only)
 */
async function deleteDoc(req, res) {
  const { id } = req.params;

  try {
    const docs = await db.query('SELECT * FROM documents WHERE id = ?', [id]);
    if (docs.length === 0) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    const doc = docs[0];

    // Remove file from disk
    if (fs.existsSync(doc.file_path)) {
      try {
        fs.unlinkSync(doc.file_path);
      } catch (err) {
        console.error(`Failed to delete physical file at ${doc.file_path}:`, err.message);
      }
    }

    // Delete record (will cascade delete chunks if constraint is supported, or we do it manually)
    await db.execute('DELETE FROM document_chunks WHERE document_id = ?', [id]);
    await db.execute('DELETE FROM documents WHERE id = ?', [id]);

    res.status(200).json({ message: 'Document and all associated chunks deleted successfully.' });
  } catch (err) {
    console.error('Delete document error:', err);
    res.status(500).json({ error: 'Failed to delete document.' });
  }
}

/**
 * Manually trigger reprocessing of an existing document (Admin only)
 */
async function processDoc(req, res) {
  const { id } = req.params;

  try {
    const docs = await db.query('SELECT * FROM documents WHERE id = ?', [id]);
    if (docs.length === 0) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    // Start background processing
    processDocumentInternal(id).catch(err => {
      console.error('Manual doc processing background error:', err);
    });

    res.status(200).json({
      message: 'Processing started in the background.',
      documentId: id,
      status: 'processing'
    });
  } catch (err) {
    console.error('Reprocess document error:', err);
    res.status(500).json({ error: 'Failed to initiate document processing.' });
  }
}

module.exports = {
  uploadDoc,
  getDocs,
  getDocById,
  deleteDoc,
  processDoc
};
