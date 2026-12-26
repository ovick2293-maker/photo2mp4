import "dotenv/config";
import express from "express";
import multer from "multer";
import { fal } from "@fal-ai/client";

const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    cb(null, ["image/jpeg", "image/png", "image/webp"].includes(file.mimetype));
  }
});

app.use(express.static("public"));
app.get("/api/health", (_req, res) => res.json({ ok: true, configured: Boolean(process.env.FAL_KEY) }));

app.post("/api/generate", upload.single("photo"), async (req, res) => {
  try {
    if (!process.env.FAL_KEY) return res.status(503).json({ error: "Сервис генерации ещё не подключён: добавьте FAL_KEY в переменные окружения." });
    if (!req.file) return res.status(400).json({ error: "Загрузите JPG, PNG или WEBP фотографию." });

    fal.config({ credentials: process.env.FAL_KEY });
    const photo = new File([req.file.buffer], req.file.originalname || "photo.jpg", { type: req.file.mimetype });
    const imageUrl = await fal.storage.upload(photo);
    const prompt = String(req.body.prompt || "").slice(0, 4000) ||
      "Animate this family photograph naturally and respectfully. Preserve every person's identity, facial features, age, clothing and the original composition. Gentle natural blinking and subtle warm smiles, slight realistic movement only. Soft snowflakes drift slowly through the scene. Very gentle cinematic camera push-in. No face distortion, no extra people, no scene cuts, photorealistic.";
    const duration = ["5", "10", "15"].includes(req.body.duration) ? req.body.duration : "5";

    const result = await fal.subscribe("fal-ai/kling-video/v3/standard/image-to-video", {
      input: { start_image_url: imageUrl, prompt, duration, generate_audio: false },
      logs: false
    });
    if (!result?.data?.video?.url) throw new Error("Модель не вернула ссылку на видео.");
    res.json({ videoUrl: result.data.video.url, contentType: result.data.video.content_type || "video/mp4" });
  } catch (error) {
    console.error("Generation failed:", error);
    res.status(500).json({ error: error?.message || "Не удалось создать видео. Попробуйте ещё раз." });
  }
});


// Dedicated endpoint used by the multi-scene "Третье сердце" studio.
app.post("/api/series/generate", upload.single("photo"), async (req, res) => {
  try {
    if (!process.env.FAL_KEY) return res.status(503).json({ error: "Не подключён FAL_KEY. Добавьте ключ fal.ai в Render → Environment." });
    if (!req.file) return res.status(400).json({ error: "Для сцены загрузите JPG, PNG или WEBP референс-кадр (до 20 МБ)." });
    const prompt = String(req.body.prompt || "").trim().slice(0, 4000);
    if (!prompt) return res.status(400).json({ error: "Добавьте режиссёрский промпт сцены." });
    const duration = ["5", "10", "15"].includes(req.body.duration) ? req.body.duration : "10";
    fal.config({ credentials: process.env.FAL_KEY });
    const photo = new File([req.file.buffer], req.file.originalname || "scene.jpg", { type: req.file.mimetype });
    const imageUrl = await fal.storage.upload(photo);
    const result = await fal.subscribe("fal-ai/kling-video/v3/standard/image-to-video", {
      input: { start_image_url: imageUrl, prompt, duration, generate_audio: false }, logs: false
    });
    if (!result?.data?.video?.url) throw new Error("Kling не вернул ссылку на готовый видеоклип.");
    res.json({ videoUrl: result.data.video.url, contentType: result.data.video.content_type || "video/mp4", duration });
  } catch (error) {
    console.error("Series scene generation failed:", error);
    res.status(500).json({ error: error?.message || "Не удалось создать сцену. Проверьте ключ и баланс fal.ai." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Photo2MP4 listening on ${port}`));
