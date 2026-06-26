const db = require('./config/db');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const chunkService = require('./services/chunkService');
const aiService = require('./services/aiService');

const scenarios = [
  ['leave-policy', 'Policy', 'employee-leave-policy.txt'],
  ['onboarding-sop', 'Standard Operating Procedure', 'new-hire-onboarding-sop.txt'],
  ['employee-handbook', 'Employee Handbook', 'employee-handbook.txt'],
  ['product-documentation', 'Product Documentation', 'knowledge-assistant-product-guide.txt'],
  ['technical-architecture', 'Technical Architecture', 'technical-architecture.txt'],
  ['research-report', 'Research Report', 'enterprise-search-research-report.txt'],
  ['training-material', 'Training Material', 'secure-data-handling-training.txt'],
  ['compliance-document', 'Compliance', 'data-privacy-and-retention-compliance.txt']
];

async function ensureUser({ name, email, password, role }) {
  const existing = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) return existing[0].id;
  const id = uuidv4();
  const passwordHash = await bcrypt.hash(password, 10);
  await db.execute(
    'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
    [id, name, email, passwordHash, role]
  );
  return id;
}

async function seedScenario(adminId, sourceKey, category, filename) {
  const existing = await db.query('SELECT id FROM documents WHERE source_key = ?', [sourceKey]);
  if (existing.length) return { filename, status: 'already present' };

  const filePath = path.resolve(__dirname, '../../docs/business_scenarios', filename);
  const rawContent = fs.readFileSync(filePath, 'utf8').trim();
  const documentId = uuidv4();
  const chunks = chunkService.chunkText(rawContent, {
    document_name: filename,
    document_type: 'txt'
  });

  await db.execute(
    `INSERT INTO documents
      (id, document_name, document_type, mime_type, file_path, raw_content, content_hash,
       source_key, business_category, uploaded_by, processing_status, total_chunks, file_size)
     VALUES (?, ?, 'txt', 'text/plain', ?, ?, ?, ?, ?, ?, 'processing', 0, ?)`,
    [
      documentId,
      filename,
      filePath,
      rawContent,
      crypto.createHash('sha256').update(rawContent).digest('hex'),
      sourceKey,
      category,
      adminId,
      Buffer.byteLength(rawContent, 'utf8')
    ]
  );

  try {
    for (const chunk of chunks) {
      const embedding = await aiService.getEmbedding(chunk.chunkText);
      await db.execute(
        `INSERT INTO document_chunks
          (id, document_id, chunk_text, chunk_index, metadata, embedding)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          uuidv4(),
          documentId,
          chunk.chunkText,
          chunk.chunkIndex,
          JSON.stringify({ ...chunk.metadata, businessCategory: category, seeded: true }),
          JSON.stringify(embedding)
        ]
      );
    }
    await db.execute(
      "UPDATE documents SET processing_status = 'completed', total_chunks = ? WHERE id = ?",
      [chunks.length, documentId]
    );
    return { filename, status: `inserted (${chunks.length} chunks)` };
  } catch (error) {
    await db.execute("UPDATE documents SET processing_status = 'failed' WHERE id = ?", [documentId]);
    throw error;
  }
}

async function seed() {
  try {
    await db.initializeDatabase();
    const adminId = await ensureUser({
      name: 'System Administrator',
      email: 'admin@company.com',
      password: 'Admin@123',
      role: 'admin'
    });
    await ensureUser({
      name: 'Enterprise Employee',
      email: 'employee@company.com',
      password: 'Employee@123',
      role: 'employee'
    });

    console.log('Seeding Business Scenario documents into MySQL...');
    for (const scenario of scenarios) {
      const result = await seedScenario(adminId, ...scenario);
      console.log(`- ${result.filename}: ${result.status}`);
    }
    console.log('Seed complete.');
  } finally {
    await db.close();
  }
}

seed().catch(error => {
  console.error('Seeding failed:', error.message);
  process.exitCode = 1;
});
