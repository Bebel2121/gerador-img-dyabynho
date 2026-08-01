import 'server-only';
import { fetchWithTimeout } from './fetchWithTimeout';

// Cliente do BTY LLM Gateway para geração/edição de imagens (artifact-only),
// via reactus-backend (SSE) + persistência em OSS.
// Modelos usados: gpt-image-2-gen (texto->imagem) e gpt-image-2-edit (imagem->imagem).

const GENERATION_TIMEOUT_MS = 120_000; // geração de imagem costuma levar ~30-60s
const UPLOAD_TIMEOUT_MS = 30_000;

type SseEvent = { event: string; data: string };

function parseSse(raw: string): SseEvent[] {
  const events: SseEvent[] = [];
  const blocks = raw.split('\n\n');
  for (const block of blocks) {
    const lines = block.split('\n');
    let event = '';
    let data = '';
    for (const line of lines) {
      if (line.startsWith('event:')) event = line.slice('event:'.length).trim();
      if (line.startsWith('data:')) data += line.slice('data:'.length).trim();
    }
    if (event) events.push({ event, data });
  }
  return events;
}

async function callLlmServerSse(model: string, body: Record<string, unknown>): Promise<unknown> {
  const baseUrl = process.env.REACTUS_BASE_URL;
  const apiKey = process.env.BTY_LLM_SERVER_API_KEY;
  const projectId = process.env.HAPPYSEEDS_PROJECT_ID;

  if (!baseUrl || !apiKey || !projectId) {
    throw new Error('Configuração do gerador de imagem ausente (REACTUS_BASE_URL / BTY_LLM_SERVER_API_KEY / HAPPYSEEDS_PROJECT_ID).');
  }

  const res = await fetchWithTimeout(
    `${baseUrl}/v1/llm_server/sse`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'x-bty-model': model,
        'x-bty-app': projectId,
      },
      body: JSON.stringify(body),
    },
    GENERATION_TIMEOUT_MS
  );

  const raw = await res.text();
  if (!res.ok) {
    throw new Error(`Falha ao gerar imagem (HTTP ${res.status}): ${raw.slice(0, 300)}`);
  }

  const events = parseSse(raw);
  const completed = events.find((e) => e.event === 'llm_server.completed');
  const failed = events.find((e) => e.event === 'llm_server.failed');

  if (failed) {
    let message = 'Geração de imagem falhou.';
    try {
      const parsed = JSON.parse(failed.data);
      message = parsed?.message || parsed?.error || message;
    } catch {
      // mantém mensagem padrão
    }
    throw new Error(message);
  }

  if (!completed) {
    throw new Error('Resposta inesperada do gerador de imagem (sem evento de conclusão).');
  }

  const parsed = JSON.parse(completed.data);
  return parsed.data;
}

async function persistBase64ToOss(dataUri: string): Promise<string> {
  const baseUrl = process.env.REACTUS_BASE_URL;
  const apiKey = process.env.BTY_LLM_SERVER_API_KEY;
  const projectId = process.env.HAPPYSEEDS_PROJECT_ID;

  const res = await fetchWithTimeout(
    `${baseUrl}/v1/llm_server/upload_base64_file`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey as string,
      },
      body: JSON.stringify({ project_id: projectId, content: dataUri }),
    },
    UPLOAD_TIMEOUT_MS
  );

  const json = (await res.json()) as { success: boolean; data?: string; message?: string };
  if (!json.success || !json.data) {
    throw new Error(`Falha ao salvar imagem: ${json.message || 'erro desconhecido'}`);
  }
  return json.data;
}

/** Gera uma imagem nova a partir de um prompt em texto livre. */
export async function generateImageFromPrompt(prompt: string, size: '1024x1024' | '1536x1024' | '1024x1536' = '1024x1024'): Promise<string> {
  const result = (await callLlmServerSse('gpt-image-2-gen', {
    model: 'gpt-image-2',
    prompt,
    n: 1,
    size,
    quality: 'medium',
    background: 'auto',
    output_format: 'png',
  })) as { data?: Array<{ b64_json?: string }> };

  const b64 = result?.data?.[0]?.b64_json;
  if (!b64) throw new Error('O gerador não retornou uma imagem.');

  const cleanB64 = b64.replace(/\s/g, '');
  return persistBase64ToOss(`data:image/png;base64,${cleanB64}`);
}

/** Edita uma imagem existente (dataUri PNG, já normalizada) a partir de uma instrução. */
export async function editImageFromPrompt(imageDataUri: string, prompt: string, size: '1024x1024' | '1536x1024' | '1024x1536' = '1024x1024'): Promise<string> {
  const cleanInput = imageDataUri.replace(/\s/g, '');

  const result = (await callLlmServerSse('gpt-image-2-edit', {
    images: [{ image_url: cleanInput }],
    prompt,
    model: 'gpt-image-2',
    n: 1,
    size,
    quality: 'medium',
    background: 'auto',
    output_format: 'png',
  })) as { data?: Array<{ b64_json?: string }> };

  const b64 = result?.data?.[0]?.b64_json;
  if (!b64) throw new Error('A edição não retornou uma imagem.');

  const cleanB64 = b64.replace(/\s/g, '');
  return persistBase64ToOss(`data:image/png;base64,${cleanB64}`);
}
