const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS so the React Native app can call this API
app.use(cors());

// Parse JSON request bodies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Local database mockup file path
const DATA_FILE = path.join(__dirname, 'applications.json');

// Helper to read submissions
const readSubmissions = () => {
  if (!fs.existsSync(DATA_FILE)) {
    return [];
  }
  try {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Error reading database file:', error);
    return [];
  }
};

// Helper to write submissions
const writeSubmissions = (data) => {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error('Error writing to database file:', error);
  }
};

// GET endpoint to list all applications
app.get('/api/applications', (req, res) => {
  const submissions = readSubmissions();
  res.json({
    success: true,
    count: submissions.length,
    data: submissions
  });
});

// POST endpoint to handle the React Native application upload
app.post('/api/applications', (req, res) => {
  console.log('Received payload:', req.body);

  const { title, body, userId } = req.body;

  if (!title) {
    return res.status(400).json({
      success: false,
      message: 'Missing required field: title'
    });
  }

  let parsedBody = {};
  
  // React Native client sends JSON-stringified details in the 'body' property
  if (typeof body === 'string') {
    try {
      parsedBody = JSON.parse(body);
    } catch (e) {
      console.warn('Failed to parse body string as JSON, using raw string value');
      parsedBody = { rawText: body };
    }
  } else if (body && typeof body === 'object') {
    parsedBody = body;
  }

  // Build the structured submission entry
  const newSubmission = {
    id: `submission_${Date.now()}`,
    userId: userId || 1,
    title: title,
    description: parsedBody.description || '',
    category: parsedBody.category || '',
    email: parsedBody.email || '',
    phone: parsedBody.phone || '',
    address: parsedBody.address || '',
    price: parsedBody.price || '',
    notes: parsedBody.notes || '',
    attachments: parsedBody.attachments || {},
    submittedAt: parsedBody.submittedAt || new Date().toISOString(),
    receivedAt: new Date().toISOString()
  };

  // Save to our local JSON database file
  const submissions = readSubmissions();
  submissions.push(newSubmission);
  writeSubmissions(submissions);

  console.log('Successfully saved submission:', newSubmission.id);

  // Return response in format compatible with client expectations
  res.status(201).json({
    success: true,
    message: 'Application uploaded successfully',
    id: newSubmission.id,
    data: newSubmission
  });
});

// Start the server
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(` House Application API Server is running on port ${PORT}`);
  console.log(` Endpoint: POST http://localhost:${PORT}/api/applications`);
  console.log(` Endpoint: GET  http://localhost:${PORT}/api/applications`);
  console.log(` Database: ${DATA_FILE}`);
  console.log(`===================================================`);
});
