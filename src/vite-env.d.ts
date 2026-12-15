/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENABLE_MOCK_DATA?: string;
  readonly VITE_MEDIAPIPE_WASM_URL?: string;
  readonly VITE_MEDIAPIPE_GESTURE_MODEL_URL?: string;
  readonly VITE_PEER_PREFIX?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
