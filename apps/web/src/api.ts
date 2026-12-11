const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace(/\/$/, '');
export const API_URL = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

const TOKEN_KEY = 'vidora_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const text = await res.text();
  let data: any = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text || 'Serverdan kutilmagan javob' };
  }

  if (!res.ok) {
    throw new Error(data.message || `Xatolik (${res.status})`);
  }
  return data as T;
}

export type CloudinarySignResponse = {
  timestamp: number;
  signature: string;
  folder: string;
  apiKey: string;
  cloudName: string;
  resourceType: 'video' | 'image';
};

export type CloudinaryUploadResult = {
  secure_url: string;
  public_id: string;
  duration?: number;
  width?: number;
  height?: number;
};

export function uploadFileToCloudinary(
  file: File,
  sign: CloudinarySignResponse,
  onProgress?: (percent: number) => void
): Promise<CloudinaryUploadResult> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append('file', file);
    form.append('api_key', sign.apiKey);
    form.append('timestamp', String(sign.timestamp));
    form.append('signature', sign.signature);
    form.append('folder', sign.folder);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sign.cloudName}/${sign.resourceType}/upload`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else {
          reject(new Error(parsed?.error?.message || 'Cloudinary yuklashda xatolik'));
        }
      } catch {
        reject(new Error('Cloudinary javobini o‘qib bo‘lmadi'));
      }
    };

    xhr.onerror = () => reject(new Error('Tarmoq xatosi: fayl yuklanmadi'));
    xhr.send(form);
  });
}
