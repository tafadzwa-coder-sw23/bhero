import express from 'express';
import cors from 'cors';
import { DerivAPIClient } from '../services/derivApiClient.js';

const app = express();
app.use(cors());
app.use(express.json());

const TOKEN = '9LA9mR3KifMmi2o';
const APP_ID = 80727;

const derivClient = new DerivAPIClient(TOKEN, APP_ID);

app.get('/connect', async (req, res) => {
  try {
    await derivClient.connect();
    res.json({ status: 'Connected to Deriv API' });
  } catch (error) {
    res.status(500).json({ error: error.toString() });
  }
});

app.post('/request', async (req, res) => {
  const { name, params } = req.body;
  try {
    const response = await derivClient.sendRequest(name, params);
    res.json(response);
  } catch (error) {
    res.status(500).json({ error: error.toString() });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Backend API listening on port ${PORT}`);
});
