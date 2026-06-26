const db = require('./config/db');
const parser = require('./services/parserService');
const chunker = require('./services/chunkService');
const ai = require('./services/aiService');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

async function runTests() {
  console.log('--- STARTING BACKEND PIPELINE VERIFICATION TESTS ---');

  try {
    // 1. Initialize DB
    console.log('\n[1/6] Initializing Database Schema...');
    await db.initializeDatabase();
    console.log('SUCCESS: Database structure set up correctly.');

    // 2. Test Password Hashing and User Insertion
    console.log('\n[2/6] Testing User Registration & Hashing...');
    const testId = uuidv4();
    const testName = 'Admin Test User';
    const testEmail = `test_admin_${Date.now()}@company.com`;
    const plainPassword = 'secure_password_123';
    
    const hash = await bcrypt.hash(plainPassword, 10);
    await db.execute(
      'INSERT INTO users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [testId, testName, testEmail, hash, 'admin']
    );

    // Verify insertion
    const users = await db.query('SELECT * FROM users WHERE email = ?', [testEmail]);
    if (users.length === 1 && users[0].name === testName) {
      console.log(`SUCCESS: User registered and hashed successfully. ID: ${users[0].id}`);
    } else {
      throw new Error('User registry verification failed.');
    }

    // 3. Test File Parser
    console.log('\n[3/6] Testing Document Text Parsing...');
    const testFilePath = path.resolve(__dirname, '../../docs/test_data_privacy.txt');
    if (!fs.existsSync(testFilePath)) {
      throw new Error(`Test file not found at: ${testFilePath}`);
    }
    const buffer = fs.readFileSync(testFilePath);
    const text = await parser.parseFile(buffer, 'txt');
    console.log(`SUCCESS: Text parsed successfully. Total characters: ${text.length}`);
    console.log('--- PREVIEW ---');
    console.log(text.substring(0, 150) + '...');
    console.log('---------------');

    // 4. Test Text Chunker
    console.log('\n[4/6] Testing Overlapping Chunker...');
    const docMetadata = { document_name: 'test_data_privacy.txt', document_type: 'txt' };
    const chunks = chunker.chunkText(text, docMetadata);
    console.log(`SUCCESS: Created ${chunks.length} chunks from text.`);
    chunks.forEach((c, idx) => {
      console.log(`  - Chunk ${idx + 1}: index=${c.chunkIndex}, size=${c.metadata.charCount} chars, start=${c.metadata.startChar}, end=${c.metadata.endChar}`);
    });

    // 5. Test Embeddings Vector Generation
    console.log('\n[5/6] Testing AI Vector Embeddings Generation (Mock/Gemini)...');
    const firstChunkText = chunks[0].chunkText;
    const embedding = await ai.getEmbedding(firstChunkText);
    console.log(`SUCCESS: Vector generated successfully. Dimensions: ${embedding.length}`);
    console.log(`  - Sample vector values (first 5 floats): [${embedding.slice(0, 5).join(', ')}]`);

    // 6. Test Cosine Similarity Math
    console.log('\n[6/6] Testing Query Cosine Similarity Vector matching...');
    const query = 'What are database encryption controls?';
    const queryEmbedding = await ai.getEmbedding(query);
    
    // Calculate Cosine Similarity
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < queryEmbedding.length; i++) {
      dot += queryEmbedding[i] * embedding[i];
      normA += queryEmbedding[i] * queryEmbedding[i];
      normB += embedding[i] * embedding[i];
    }
    const similarity = dot / (Math.sqrt(normA) * Math.sqrt(normB));
    console.log(`SUCCESS: Calculated similarity score: ${similarity.toFixed(4)}`);

    console.log('\n======================================================');
    console.log(' ALL BACKEND RAG SYSTEM PIPELINE CHECKS PASSED!');
    console.log('======================================================');
    
    // Cleanup test user
    await db.execute('DELETE FROM users WHERE id = ?', [testId]);
    process.exit(0);
  } catch (err) {
    console.error('\nCRITICAL TEST FAILURE:', err);
    process.exit(1);
  }
}

runTests();
