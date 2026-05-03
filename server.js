import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs/promises';
import path from 'path';
import Replicate from 'replicate';

const app = express();
const upload = multer({ dest: 'uploads/', limits: { fileSize: 8 * 1024 * 1024 } });
const replicate = new Replicate({ auth: process.env.REPLICATE_API_TOKEN });
const MODEL = process.env.REPLICATE_MODEL || 'black-forest-labs/flux-kontext-pro';

app.use(cors());
app.use(express.json({ limit: '12mb' }));
app.use(express.static('public'));

function treatmentPrompt({ sessions, treatment, area, goal }) {
  const intensity = {
    6: 'very subtle early improvement',
    12: 'moderate but realistic visible improvement',
    18: 'stronger cumulative improvement while remaining natural',
    24: 'most noticeable realistic improvement while preserving anatomy and identity'
  }[sessions] || 'subtle realistic improvement';

  const treatmentText = {
    endospheres: 'Endospheres-style lymphatic drainage and tissue smoothing: reduce puffiness, soften cellulite texture, improve skin smoothness, and make the treated area look less inflamed.',
    cryoskin: 'Cryoskin/Neveskin-style contouring: subtly refine the outline, reduce visible puffiness, improve firmness, and make the target area look slightly more sculpted.',
    combo: 'combined Endospheres and Cryoskin/Neveskin-style result: smoother texture, reduced puffiness, improved firmness, and subtly more sculpted contours.'
  }[treatment] || 'body contouring result: smoother texture, reduced puffiness, and subtle contour refinement.';

  return `Edit this real client photo for a professional cosmetic consultation preview. Keep the same person, face identity, skin tone, body shape, pose, lighting, clothing, background, camera angle, and natural proportions. Do not make them look like a different person. Apply a ${intensity} for ${sessions} sessions focused on the ${area} with the goal of ${goal}. Treatment look: ${treatmentText} Make the result photorealistic, conservative, believable, and non-surgical. Avoid exaggerated weight loss, unrealistic waist shrinking, distorted limbs, plastic skin, or beauty-filter effects. Output only the edited realistic image.`;
}

async function fileToDataUri(filePath, mimetype) {
  const buffer = await fs.readFile(filePath);
  return `data:${mimetype};base64,${buffer.toString('base64')}`;
}

function normalizeOutput(output) {
  if (!output) return null;
  if (typeof output === 'string') return output;
  if (Array.isArray(output)) {
    const first = output.find(Boolean);
    if (typeof first === 'string') return first;
    if (first?.url) return first.url;
  }
  if (output.url) return output.url;
  if (output.image) return output.image;
  return null;
}

app.post('/api/simulate', upload.single('photo'), async (req, res) => {
  try {
    if (!process.env.REPLICATE_API_TOKEN) {
      return res.status(500).json({ error: 'Missing REPLICATE_API_TOKEN on the server.' });
    }
    if (!req.file) return res.status(400).json({ error: 'No photo uploaded.' });

    const sessions = Number(req.body.sessions || 12);
    const treatment = req.body.treatment || 'combo';
    const area = req.body.area || 'body';
    const goal = req.body.goal || 'smoother, firmer, more sculpted appearance';
    const prompt = treatmentPrompt({ sessions, treatment, area, goal });
    const image = await fileToDataUri(req.file.path, req.file.mimetype);

    // Different image-editing models use slightly different input names.
    // This default works for many instruction-based editors; if your chosen model
    // expects another key, adjust this object after checking the model's API tab.
    const input = {
      image,
      prompt,
      aspect_ratio: 'match_input_image',
      output_format: 'jpg',
      safety_tolerance: 2
    };

    const output = await replicate.run(MODEL, { input });
    await fs.unlink(req.file.path).catch(() => {});

    const imageUrl = normalizeOutput(output);
    if (!imageUrl) return res.status(502).json({ error: 'AI model returned no image.', raw: output });

    res.json({ imageUrl, prompt, sessions, treatment, area, goal });
  } catch (err) {
    console.error(err);
    if (req.file?.path) await fs.unlink(req.file.path).catch(() => {});
    res.status(500).json({ error: err.message || 'Image simulation failed.' });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Cryo AI simulator running on http://localhost:${port}`));
