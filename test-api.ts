import axios, { AxiosError } from 'axios';

const API_URL = 'http://localhost:3001/api';

// Test valid JSON
async function testValidJson(): Promise<void> {
  try {
    console.log('\n--- Testing valid JSON ---');
    const response = await axios.get(`${API_URL}/courses`);
    console.log('Success! Received courses:', response.data.length);
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      console.error('Error with valid request:', error.message);
    } else {
      console.error('Unknown error:', error);
    }
  }
}

// Test malformed JSON
async function testInvalidJson(): Promise<void> {
  try {
    console.log('\n--- Testing invalid JSON ---');
    await axios.post(
      `${API_URL}/courses`,
      // This JSON is invalid (missing quotes around "hello")
      '{ "title": "Test Course", "description": "Test Description", "name":hello }',
      { 
        headers: { 'Content-Type': 'application/json' },
        validateStatus: () => true // Don't throw on error status
      }
    );
  } catch (error: unknown) {
    // This should catch the SyntaxError
    if (axios.isAxiosError(error)) {
      console.log('Successfully caught error:', error.message);
      console.log('Error response:', error.response?.data);
    } else {
      console.log('Unknown error:', String(error));
    }
  }
}

// Run tests
async function runTests(): Promise<void> {
  await testValidJson();
  await testInvalidJson();
}

runTests().catch((err: unknown) => console.error('Test failed:', err)); 