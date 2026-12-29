import { faceGeometry, type FaceGeometry } from "@/lib/face-points";
import { BASE_PATH } from "@/lib/site";

/**
 * Finds a face on this device. The detector and its two small models are served from this
 * site (public/models), so the photo is never sent anywhere. Loaded only when a photo is read.
 */
type Engine = typeof import("@vladmandic/face-api");
let engine: Promise<Engine> | null = null;

export function loadFaceEngine(): Promise<Engine> {
  engine ??= (async () => {
    const api = (await import("@vladmandic/face-api/dist/face-api.esm.js")) as unknown as Engine;
    await Promise.all([api.nets.tinyFaceDetector.loadFromUri(`${BASE_PATH}/models`), api.nets.faceLandmark68Net.loadFromUri(`${BASE_PATH}/models`)]);
    return api;
  })();
  engine.catch(() => { engine = null; });
  return engine;
}

/** The largest face in the photo, or null. */
export async function findFace(photo: HTMLCanvasElement): Promise<FaceGeometry | null> {
  const api = await loadFaceEngine();
  const faces = await api
    .detectAllFaces(photo, new api.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.4 }))
    .withFaceLandmarks();
  const largest = faces.sort((a, b) => b.detection.box.area - a.detection.box.area)[0];
  return largest ? faceGeometry(largest.landmarks.positions, photo) : null;
}
